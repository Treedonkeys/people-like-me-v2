import React from 'react'
import { useNavigate } from 'react-router-dom'
import { MatchNotifications } from './MatchNotifications'

const ChatIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
)

function Navigation({ onSignIn, onSignUp, profile, onSignOut }) {
  const navigate = useNavigate()
  const isSignedIn = !!profile

  return (
    <nav className="fixed top-0 left-0 right-0 flex justify-end items-center px-6 py-4 z-50 bg-[#F1EEE3]/80 backdrop-blur-sm">
      {!isSignedIn ? (
        <>
          <button onClick={onSignIn} className="nav-link">Sign In</button>
          <button onClick={onSignUp} className="nav-link">Sign Up</button>
        </>
      ) : (
        <button onClick={onSignOut} className="nav-link">Sign Out</button>
      )}
      <button onClick={() => navigate('/groups')} className="nav-link">Groups</button>
      <button onClick={() => navigate('/chat')} className="nav-link flex items-center gap-1">
        <ChatIcon />
        <span>Messages</span>
      </button>
      <button onClick={() => navigate('/profile')} className="nav-link">
        {profile?.display_name || 'Profile'}
      </button>
      <button onClick={() => navigate('/agents')} className="nav-link">Agents</button>
      {isSignedIn && <MatchNotifications />}
    </nav>
  )
}

export default Navigation
