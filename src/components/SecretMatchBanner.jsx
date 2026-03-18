import React, { useState, useEffect } from 'react'
import { api } from '../services/api'

/**
 * Secret Match Banner
 * 
 * Shows a persistent notification when two profiles share secret interests.
 * The actual interests are never revealed - just that there's a match.
 */
function SecretMatchBanner({ profileId, otherProfileId }) {
  const [matchInfo, setMatchInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const checkMatch = async () => {
      if (!profileId || !otherProfileId) return
      
      // Don't check if user dismissed this match before
      const dismissedKey = `secret_match_dismissed_${profileId}_${otherProfileId}`
      if (localStorage.getItem(dismissedKey)) {
        setDismissed(true)
        setLoading(false)
        return
      }
      
      try {
        const result = await api.checkSecretMatches(profileId, otherProfileId)
        if (result.has_match) {
          setMatchInfo(result)
        }
      } catch (err) {
        // Silently fail - secret matching is optional
        console.log('Secret match check failed:', err)
      } finally {
        setLoading(false)
      }
    }
    
    checkMatch()
  }, [profileId, otherProfileId])

  const handleDismiss = () => {
    const dismissedKey = `secret_match_dismissed_${profileId}_${otherProfileId}`
    localStorage.setItem(dismissedKey, 'true')
    setDismissed(true)
  }

  if (loading || dismissed || !matchInfo || !matchInfo.has_match) {
    return null
  }

  return (
    <div className="bg-gradient-to-r from-[#8a3a3a]/10 via-[#8a3a3a]/5 to-transparent border-l-4 border-[#8a3a3a] p-4 mb-6">
      <div className="flex items-start gap-3">
        <span className="text-2xl">🔮</span>
        <div className="flex-1">
          <h3 className="text-[#8a3a3a] font-medium mb-1" style={{ fontFamily: 'Courier Prime, monospace' }}>
            Secret Connection
          </h3>
          <p className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
            You and this person share {matchInfo.match_count} secret interest{matchInfo.match_count > 1 ? 's' : ''}!
            The actual interests remain private - but the connection is real.
          </p>
        </div>
        <button
          onClick={handleDismiss}
          className="text-[#aaa] hover:text-[#8a3a3a] text-lg leading-none"
          title="Dismiss"
        >
          ×
        </button>
      </div>
    </div>
  )
}

export default SecretMatchBanner
