import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'

export default function SignIn() {
  const navigate = useNavigate()
  const [authMethod, setAuthMethod] = useState('email') // 'email', 'siwe', 'google'
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState(null)
  const [debugInfo, setDebugInfo] = useState(null)
  
  // Email form state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleEmailSignIn = async (e) => {
    e.preventDefault()
    setIsConnecting(true)
    setError(null)
    
    try {
      console.log('[AUTH] Attempting email login...')
      const result = await api.loginEmail(email, password)
      console.log('[AUTH] Login successful:', { has_token: !!result.token, is_new_user: result.is_new_user })
      
      if (result.token) {
        localStorage.setItem('plm_token', result.token)
        localStorage.setItem('plm_profile_id', result.profile_id)
        navigate(result.is_new_user ? '/onboarding' : '/')
      }
    } catch (err) {
      console.error('[AUTH] Email login failed:', err)
      setError(err.message || 'Login failed. Please check your credentials.')
    } finally {
      setIsConnecting(false)
    }
  }

  const handleEthereumSignIn = async () => {
    setIsConnecting(true)
    setError(null)
    
    try {
      console.log('[SIWE] Starting sign-in process...')
      
      // Check if MetaMask is installed
      if (typeof window.ethereum === 'undefined') {
        console.error('[SIWE] window.ethereum is undefined - MetaMask not installed')
        setError('Please install MetaMask to sign in with Ethereum')
        return
      }
      
      console.log('[SIWE] window.ethereum detected:', window.ethereum)

      // Check if multiple wallets are injected (common conflict)
      const providers = window.ethereum.providers
      if (providers && providers.length > 1) {
        console.log('[SIWE] Multiple wallet providers detected:', providers.length)
        // Prefer MetaMask specifically
        const metamaskProvider = providers.find(p => p.isMetaMask)
        if (metamaskProvider) {
          console.log('[SIWE] Using MetaMask provider from providers list')
          window.ethereum = metamaskProvider
        }
      }

      // Request account access with timeout
      console.log('[SIWE] Calling eth_requestAccounts...')
      let accounts
      try {
        accounts = await Promise.race([
          window.ethereum.request({ method: 'eth_requestAccounts' }),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('MetaMask timeout - check if popup is blocked')), 30000)
          )
        ])
        console.log('[SIWE] Accounts received:', accounts)
      } catch (accountErr) {
        console.error('[SIWE] Failed to get accounts:', accountErr)
        throw new Error(`MetaMask connection failed: ${accountErr.message || 'User rejected or popup blocked'}`)
      }
      const address = accounts[0]
      console.log('[SIWE] Using address:', address)

      // Get nonce from backend
      console.log('[SIWE] Fetching nonce from backend...')
      let nonce
      try {
        const nonceRes = await api.getNonce()
        nonce = nonceRes.nonce
        console.log('[SIWE] Nonce received:', nonce)
      } catch (nonceErr) {
        console.error('[SIWE] Failed to get nonce:', nonceErr)
        throw new Error(`Backend error: ${nonceErr.message || 'Cannot connect to authentication server'}`)
      }

      // Create SIWE message object (what backend expects)
      // Use window.location to support any deployment domain
      const domain = window.location.host
      const uri = window.location.origin
      const chainId = 1  // Integer, not string
      const issuedAt = new Date().toISOString()
      
      // Build the message string
      const message = `${domain} wants you to sign in with your Ethereum account:
${address}

Sign this message to authenticate with People Like Me.

URI: ${uri}
Version: 1
Chain ID: ${chainId}
Nonce: ${nonce}
Issued At: ${issuedAt}`

      // Sign the message
      console.log('[SIWE] Requesting signature...')
      let signature
      try {
        signature = await Promise.race([
          window.ethereum.request({
            method: 'personal_sign',
            params: [message, address]
          }),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Signature timeout')), 60000)
          )
        ])
        console.log('[SIWE] Signature received:', signature.substring(0, 20) + '...')
      } catch (signErr) {
        console.error('[SIWE] Failed to sign message:', signErr)
        throw new Error(`Message signing failed: ${signErr.message || 'User rejected or timeout'}`)
      }

      // Send the actual message string that was signed (not JSON)
      // The backend needs the exact string to verify the signature
      console.log('[SIWE] Verifying signature with backend...')
      let result
      try {
        result = await api.verifySiwe(message, signature)
        console.log('[SIWE] Verification successful:', { is_new_user: result.is_new_user, has_token: !!result.token })
      } catch (verifyErr) {
        console.error('[SIWE] Verification failed:', verifyErr)
        throw new Error(`Server verification failed: ${verifyErr.message || 'Invalid signature or server error'}`)
      }
      const { token, profile, is_new_user } = result
      
      // Store token and profile
      localStorage.setItem('plm_token', token)
      localStorage.setItem('plm_profile_id', profile.id)
      localStorage.setItem('profile', JSON.stringify(profile))
      if (profile && profile.id) {
        localStorage.setItem('plm_profile_id', profile.id)
      }
      
      // Redirect to onboarding or home
      if (is_new_user) {
        navigate('/onboarding')
      } else {
        navigate('/')
      }
    } catch (err) {
      console.error('[SIWE] Full error:', err)
      console.error('[SIWE] Error stack:', err.stack)
      setError(err.message || 'Failed to sign in')
      setDebugInfo(JSON.stringify({
        error: err.message,
        stack: err.stack,
        hasEthereum: typeof window.ethereum !== 'undefined',
        ethereumType: typeof window.ethereum,
        providers: window.ethereum?.providers?.length || 'none',
        isMetaMask: window.ethereum?.isMetaMask,
        timestamp: new Date().toISOString()
      }, null, 2))
    } finally {
      setIsConnecting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F1EEE3] px-4">
      <button 
        onClick={() => navigate('/')}
        className="absolute top-4 left-4 text-sm text-[#5a5a5a] hover:text-[#2a2a2a]"
        style={{ fontFamily: 'Courier Prime, monospace' }}
      >
        ← Back
      </button>
      
      <h1 className="text-2xl md:text-3xl tracking-[0.15em] mb-8 text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
        Sign In
      </h1>
      
      {/* Auth Method Tabs */}
      <div className="w-full max-w-[400px] mb-6">
        <div className="flex border-b border-[#2a2a2a]">
          <button
            onClick={() => setAuthMethod('email')}
            className={`flex-1 py-2 text-sm ${authMethod === 'email' ? 'border-b-2 border-[#2a2a2a] font-bold' : 'text-[#5a5a5a]'}`}
            style={{ fontFamily: 'Courier Prime, monospace' }}
          >
            Email
          </button>
          <button
            onClick={() => setAuthMethod('siwe')}
            className={`flex-1 py-2 text-sm ${authMethod === 'siwe' ? 'border-b-2 border-[#2a2a2a] font-bold' : 'text-[#5a5a5a]'}`}
            style={{ fontFamily: 'Courier Prime, monospace' }}
          >
            Ethereum (Beta)
          </button>
        </div>
      </div>

      {/* Email Form */}
      {authMethod === 'email' && (
        <form onSubmit={handleEmailSignIn} className="w-full max-w-[400px] space-y-4">
          <div>
            <label className="block text-sm mb-1 text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full p-3 border border-dashed border-[#2a2a2a] bg-transparent"
              style={{ fontFamily: 'Courier Prime, monospace' }}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full p-3 border border-dashed border-[#2a2a2a] bg-transparent"
              style={{ fontFamily: 'Courier Prime, monospace' }}
              placeholder="••••••••"
            />
          </div>
          <button 
            type="submit"
            disabled={isConnecting}
            className="w-full p-4 border border-dashed border-[#2a2a2a] bg-[#2a2a2a] text-[#F1EEE3] hover:bg-[#3a3a3a] transition-colors disabled:opacity-50"
            style={{ fontFamily: 'Courier Prime, monospace' }}
          >
            {isConnecting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      )}

      {/* SIWE Form */}
      {authMethod === 'siwe' && (
        <div className="w-full max-w-[400px] space-y-4">
          <p className="text-sm text-[#5a5a5a] text-center" style={{ fontFamily: 'Courier Prime, monospace' }}>
            Sign in with your Ethereum wallet (experimental)
          </p>
          <button 
            onClick={handleEthereumSignIn}
            disabled={isConnecting}
            className="w-full p-4 border border-dashed border-[#2a2a2a] bg-[#2a2a2a] text-[#F1EEE3] hover:bg-[#3a3a3a] transition-colors disabled:opacity-50"
            style={{ fontFamily: 'Courier Prime, monospace' }}
          >
            {isConnecting ? 'Connecting to MetaMask...' : 'Connect MetaMask'}
          </button>
          <p className="text-xs text-[#8a3a3a] text-center" style={{ fontFamily: 'Courier Prime, monospace' }}>
            Note: SIWE is currently experimental and may not work reliably.
          </p>
        </div>
      )}
      
      {error && (
        <div className="mt-4 p-4 border border-dashed border-[#8a3a3a] text-[#8a3a3a] text-sm" style={{ fontFamily: 'Courier Prime, monospace' }}>
          {error}
        </div>
      )}
      
      {debugInfo && (
        <div className="mt-4 p-4 border border-dashed border-[#5a5a5a] text-[#5a5a5a] text-xs" style={{ fontFamily: 'Courier Prime, monospace' }}>
          <details>
            <summary>Debug Info</summary>
            <pre className="mt-2 whitespace-pre-wrap">{debugInfo}</pre>
          </details>
        </div>
      )}
      
      <p className="mt-8 text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
        Don't have an account?{' '}
        <button onClick={() => navigate('/signup')} className="underline hover:text-[#2a2a2a]">
          Sign up
        </button>
      </p>
    </div>
  )
}