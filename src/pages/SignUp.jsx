import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'

export default function SignUp() {
  const navigate = useNavigate()
  const [authMethod, setAuthMethod] = useState('email')
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState(null)
  
  // Email form state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')

  const handleEmailSignUp = async (e) => {
    e.preventDefault()
    setIsConnecting(true)
    setError(null)
    
    try {
      console.log('[AUTH] Attempting email registration...')
      const result = await api.registerEmail(email, password, name)
      console.log('[AUTH] Registration successful:', { is_new_user: result.is_new_user })
      
      if (result.success) {
        // Auto-login after registration
        const loginResult = await api.loginEmail(email, password)
        if (loginResult.token) {
          localStorage.setItem('plm_token', loginResult.token)
          localStorage.setItem('plm_profile_id', loginResult.profile_id)
          navigate('/onboarding')
        }
      }
    } catch (err) {
      console.error('[AUTH] Email registration failed:', err)
      setError(err.message || 'Registration failed. Please try again.')
    } finally {
      setIsConnecting(false)
    }
  }

  const handleEthereumSignUp = async () => {
    setIsConnecting(true)
    setError(null)
    
    try {
      // Check if MetaMask is installed
      if (typeof window.ethereum === 'undefined') {
        setError('Please install MetaMask to sign up with Ethereum')
        return
      }

      // Request account access
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' })
      const address = accounts[0]

      // Get nonce from backend
      const { nonce } = await api.getNonce()

      // Create SIWE message object
      // Use window.location to support any deployment domain
      const domain = window.location.host
      const uri = window.location.origin
      const chainId = 1  // Integer, not string
      const issuedAt = new Date().toISOString()
      
      // Build the message string
      const message = `${domain} wants you to sign in with your Ethereum account:
${address}

Sign this message to create your People Like Me account.

URI: ${uri}
Version: 1
Chain ID: ${chainId}
Nonce: ${nonce}
Issued At: ${issuedAt}`

      // Sign the message
      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [message, address]
      })

      // Send message and signature to backend
      const messageData = {
        domain,
        address,
        statement: 'Sign this message to create your People Like Me account.',
        uri,
        version: '1',
        chain_id: chainId,
        nonce,
        issued_at: issuedAt
      }

      // Verify signature
      const result = await api.verifySiwe(messageData, signature)
      const { token, profile, is_new_user } = result
      
      // Store token and profile
      localStorage.setItem('plm_token', token)
      localStorage.setItem('plm_profile_id', profile.id)
      localStorage.setItem('profile', JSON.stringify(profile))
      if (profile && profile.id) {
        localStorage.setItem('plm_profile_id', profile.id)
      }
      
      // Redirect to onboarding (new users always go through onboarding)
      navigate('/onboarding')
    } catch (err) {
      setError(err.message || 'Failed to sign up')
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
        Sign Up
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
        <form onSubmit={handleEmailSignUp} className="w-full max-w-[400px] space-y-4">
          <div>
            <label className="block text-sm mb-1 text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              Name (optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3 border border-dashed border-[#2a2a2a] bg-transparent"
              style={{ fontFamily: 'Courier Prime, monospace' }}
              placeholder="Your name"
            />
          </div>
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
              minLength={8}
              className="w-full p-3 border border-dashed border-[#2a2a2a] bg-transparent"
              style={{ fontFamily: 'Courier Prime, monospace' }}
              placeholder="At least 8 characters"
            />
          </div>
          <button 
            type="submit"
            disabled={isConnecting}
            className="w-full p-4 border border-dashed border-[#2a2a2a] bg-[#2a2a2a] text-[#F1EEE3] hover:bg-[#3a3a3a] transition-colors disabled:opacity-50"
            style={{ fontFamily: 'Courier Prime, monospace' }}
          >
            {isConnecting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
      )}

      {/* SIWE Form */}
      {authMethod === 'siwe' && (
        <div className="w-full max-w-[400px] space-y-4">
          <p className="text-sm text-[#5a5a5a] text-center" style={{ fontFamily: 'Courier Prime, monospace' }}>
            Sign up with your Ethereum wallet (experimental)
          </p>
          <button 
            onClick={handleEthereumSignUp}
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
      
      <p className="mt-8 text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
        Already have an account?{' '}
        <button onClick={() => navigate('/signin')} className="underline hover:text-[#2a2a2a]">
          Sign in
        </button>
      </p>
    </div>
  )
}
