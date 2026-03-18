import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, authStore } from '../services/api'

/**
 * ChatButton - A button to start a conversation with a user.
 * Shows on profile pages when viewing someone else's profile.
 */
const ChatButton = ({ profileId, displayName, dmFeeCents = 0 }) => {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [showFeeModal, setShowFeeModal] = useState(false)
  
  const currentProfileId = authStore.getProfileId()
  
  // Don't show if not logged in or viewing own profile
  if (!currentProfileId || profileId === currentProfileId) {
    return null
  }
  
  const handleClick = async () => {
    setIsLoading(true)
    
    try {
      // Try to create/get conversation using the api service
      const data = await api.createConversation(profileId, currentProfileId)
      
      // If DM fee is required, show modal
      if (data.dm_fee_required && data.dm_fee_cents > 0) {
        setShowFeeModal(true)
        setIsLoading(false)
        return
      }
      
      // Navigate to chat
      navigate(`/chat?conversation=${data.conversation_id}`)
      
    } catch (err) {
      console.error('Failed to start conversation:', err)
      alert('Failed to start conversation: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  const handlePayFee = () => {
    // For MVP: just proceed (in production, would handle payment here)
    setShowFeeModal(false)
    handleClick()
  }
  
  return (
    <>
      <button
        onClick={handleClick}
        disabled={isLoading}
        className="flex items-center gap-2 px-4 py-2 border border-dashed border-[#2a2a2a] rounded-full text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors disabled:opacity-50"
        style={{ fontFamily: 'Courier Prime, monospace' }}
      >
        {isLoading ? (
          <span>Loading...</span>
        ) : (
          <>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <span>Message</span>
          </>
        )}
      </button>
      
      {/* DM Fee Modal */}
      {showFeeModal && (
        <div className="fixed inset-0 bg-[#F1EEE3]/95 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#F1EEE3] border-2 border-dashed border-[#2a2a2a] rounded-lg p-6 max-w-sm w-full">
            <h3 className="text-lg mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
              DM Fee Required
            </h3>
            <p className="text-sm text-[#5a5a5a] mb-6" style={{ fontFamily: 'Courier Prime, monospace' }}>
              {displayName} charges ${(dmFeeCents / 100).toFixed(2)} to receive messages. 
              This helps filter spam and ensures meaningful conversations.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowFeeModal(false)}
                className="flex-1 py-2 border border-dashed border-[#aaa] rounded text-[#5a5a5a] hover:border-[#2a2a2a] hover:text-[#2a2a2a] transition-colors"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                Cancel
              </button>
              <button
                onClick={handlePayFee}
                className="flex-1 py-2 border border-dashed border-[#2a2a2a] rounded bg-[#2a2a2a] text-[#F1EEE3] hover:bg-[#3a3a3a] transition-colors"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                Pay ${(dmFeeCents / 100).toFixed(2)}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default ChatButton
