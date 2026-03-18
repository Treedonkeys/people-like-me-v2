/**
 * Client-side cryptography for secret interests
 * 
 * Secret interests are encrypted before leaving the browser.
 * The server only sees:
 * 1. encrypted_value - AES-GCM ciphertext (can't be decrypted without the key)
 * 2. search_token - SHA-256 hash of the normalized interest (for matching)
 * 
 * The encryption key is derived from the user's wallet signature + a salt stored locally.
 * This ensures even if the server is compromised, secret interests remain private.
 */

const SALT_KEY = 'plm_secret_salt'
const MASTER_KEY_KEY = 'plm_master_key'

/**
 * Get or create a salt for this user
 */
export function getOrCreateSalt() {
  let salt = localStorage.getItem(SALT_KEY)
  if (!salt) {
    // Generate 16 random bytes as base64
    const array = new Uint8Array(16)
    crypto.getRandomValues(array)
    salt = btoa(String.fromCharCode(...array))
    localStorage.setItem(SALT_KEY, salt)
  }
  return salt
}

/**
 * Clear crypto keys (for logout)
 */
export function clearCryptoKeys() {
  localStorage.removeItem(SALT_KEY)
  localStorage.removeItem(MASTER_KEY_KEY)
}

/**
 * Derive encryption key from wallet signature
 * In production, this should use the actual wallet signature
 * For now, we use a derived key from localStorage
 */
export async function deriveEncryptionKey(walletSignature) {
  const salt = getOrCreateSalt()
  const encoder = new TextEncoder()
  
  // Use PBKDF2-like approach with Web Crypto
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(walletSignature || 'fallback-key-change-me'),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  )
  
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
  
  // Store reference to key (in real implementation, we'd export and store securely)
  return key
}

/**
 * Generate a deterministic search token for an interest
 * This allows matching without revealing the actual interest
 */
export async function generateSearchToken(interest) {
  // Normalize: lowercase, trim
  const normalized = interest.toLowerCase().trim()
  const encoder = new TextEncoder()
  const data = encoder.encode(normalized)
  
  // Generate SHA-256 hash
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  
  return hashHex
}

/**
 * Encrypt a secret interest
 * Returns { encrypted_value, search_token }
 */
export async function encryptSecretInterest(interest, walletSignature) {
  const key = await deriveEncryptionKey(walletSignature)
  const encoder = new TextEncoder()
  
  // Generate IV (12 bytes for AES-GCM)
  const iv = new Uint8Array(12)
  crypto.getRandomValues(iv)
  
  // Encrypt the interest
  const encoded = encoder.encode(interest)
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  )
  
  // Combine IV + ciphertext and encode as base64
  const combined = new Uint8Array(iv.length + ciphertext.byteLength)
  combined.set(iv)
  combined.set(new Uint8Array(ciphertext), iv.length)
  
  const encrypted_value = btoa(String.fromCharCode(...combined))
  const search_token = await generateSearchToken(interest)
  
  return { encrypted_value, search_token }
}

/**
 * Decrypt a secret interest
 */
export async function decryptSecretInterest(encrypted_value, walletSignature) {
  try {
    const key = await deriveEncryptionKey(walletSignature)
    
    // Decode base64
    const combined = new Uint8Array(
      atob(encrypted_value).split('').map(c => c.charCodeAt(0))
    )
    
    // Extract IV (first 12 bytes)
    const iv = combined.slice(0, 12)
    const ciphertext = combined.slice(12)
    
    // Decrypt
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    )
    
    const decoder = new TextDecoder()
    return decoder.decode(decrypted)
  } catch (err) {
    console.error('Failed to decrypt secret interest:', err)
    return '[encrypted]'
  }
}

/**
 * Process secret interests for saving
 * Encrypts each interest and returns array for server
 */
export async function processSecretInterestsForSave(interests, walletSignature) {
  const processed = []
  
  for (const interest of interests) {
    const label = typeof interest === 'string' ? interest : interest.label
    if (!label?.trim()) continue
    
    const { encrypted_value, search_token } = await encryptSecretInterest(label.trim(), walletSignature)
    
    processed.push({
      encrypted_value,
      search_token,
      rating: interest.rating || 3
    })
  }
  
  return processed
}

/**
 * Decrypt all secret interests for display
 */
export async function decryptSecretInterests(encryptedInterests, walletSignature) {
  const decrypted = []
  
  for (const item of encryptedInterests || []) {
    if (item.encrypted_value) {
      const label = await decryptSecretInterest(item.encrypted_value, walletSignature)
      decrypted.push({
        label,
        rating: item.rating || 3
      })
    }
  }
  
  return decrypted
}

/**
 * Check for matches between two sets of secret interests
 * Returns array of matched search tokens (without revealing the actual interests)
 */
export function findSecretMatches(interestsA, interestsB) {
  const tokensA = new Set((interestsA || []).map(i => i.search_token))
  const matches = []
  
  for (const item of interestsB || []) {
    if (tokensA.has(item.search_token)) {
      matches.push(item.search_token)
    }
  }
  
  return matches
}

/**
 * Get wallet signature for crypto operations
 * In production, this would request a signature from MetaMask
 * For now, we use a derived value from the wallet address
 */
export async function getWalletSignature() {
  // Get wallet address from localStorage
  const walletAddress = localStorage.getItem('plm_wallet_address')
  if (!walletAddress) {
    // Fallback - not secure but allows testing
    return 'fallback-signature-' + localStorage.getItem('plm_profile_id')
  }
  
  // In production: request actual signature from wallet
  // const provider = new ethers.BrowserProvider(window.ethereum)
  // const signer = await provider.getSigner()
  // const signature = await signer.signMessage('People Like Me - Secret Interests Key')
  
  // For now, derive from address + salt
  const salt = getOrCreateSalt()
  const encoder = new TextEncoder()
  const data = encoder.encode(walletAddress + salt)
  const hash = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hash))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}