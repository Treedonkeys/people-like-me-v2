import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { api, authStore } from '../services/api'

function Profile() {
  const navigate = useNavigate()
  const location = useLocation()
  const [view, setView] = useState('Owner')
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showLocationEdit, setShowLocationEdit] = useState(false)
  const [newLocation, setNewLocation] = useState('')
  
  const queryParams = new URLSearchParams(location.search)
  const urlProfileId = queryParams.get('id')
  const storedId = authStore.getProfileId()
  const isOwnProfile = !urlProfileId || urlProfileId === storedId
  
  useEffect(() => {
    const loadProfile = async () => {
      const profileId = urlProfileId || storedId
      if (!profileId) {
        navigate('/onboarding')
        return
      }
      
      try {
        const data = await api.getProfile(profileId)
        setProfile(data)
        setNewLocation(data.location_name || '')
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    
    loadProfile()
  }, [navigate, urlProfileId, storedId])
  
  const handleLocationUpdate = async () => {
    try {
      await api.updateProfile(profile.id, { location_name: newLocation })
      setProfile({ ...profile, location_name: newLocation })
      setShowLocationEdit(false)
    } catch (err) {
      setError(err.message)
    }
  }
  
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F1EEE3] flex items-center justify-center">
        <p style={{ fontFamily: 'Courier Prime, monospace' }}>Loading...</p>
      </div>
    )
  }
  
  if (error) {
    return (
      <div className="min-h-screen bg-[#F1EEE3] flex items-center justify-center">
        <p className="text-[#8a3a3a]" style={{ fontFamily: 'Courier Prime, monospace' }}>Error: {error}</p>
      </div>
    )
  }
  
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F1EEE3] flex items-center justify-center">
        <p style={{ fontFamily: 'Courier Prime, monospace' }}>No profile found</p>
      </div>
    )
  }
  
  const isOwner = isOwnProfile
  const isOwnerView = view === 'Owner'
  const isDatingView = view === 'Dating'
  
  // Parse looking_for - handle both array and single value
  const lookingForList = profile.looking_for || [profile.search_intent || 'friends']
  
  // Separate interests by type for Owner view
  const interestEntries = Object.entries(profile.interests || {})
  
  // Get bio based on view
  let currentBio = profile.bio
  if (isDatingView && profile.dating_bio) {
    currentBio = profile.dating_bio
  }
  
  return (
    <div className="min-h-screen bg-[#F1EEE3]">
      {/* Header */}
      <header className="relative pt-12 pb-6 px-6">
        <button 
          onClick={() => navigate('/')}
          className="absolute left-6 top-12 text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          ← Home
        </button>
        
        {/* Location */}
        {isOwnProfile ? (
          showLocationEdit ? (
            <div className="absolute right-6 top-12 flex items-center gap-2">
              <input
                type="text"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="Planet Earth"
                className="text-xs bg-transparent border-b border-dashed border-[#2a2a2a] outline-none w-32"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              />
              <button onClick={handleLocationUpdate} className="text-xs text-[#2a2a2a]">✓</button>
              <button onClick={() => setShowLocationEdit(false)} className="text-xs text-[#aaa]">×</button>
            </div>
          ) : (
            <button
              onClick={() => setShowLocationEdit(true)}
              className="absolute right-6 top-12 text-xs text-[#5a5a5a] hover:text-[#2a2a2a] border-b border-dashed border-transparent hover:border-[#2a2a2a]"
              style={{ fontFamily: 'Courier Prime, monospace' }}
            >
              📍 {profile.location_name || 'Planet Earth'}
            </button>
          )
        ) : (
          <span className="absolute right-6 top-12 text-xs text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
            📍 {profile.location_name || 'Planet Earth'}
          </span>
        )}
        
        <h1 className="text-2xl tracking-[0.15em] text-[#2a2a2a] text-center" style={{ fontFamily: 'Courier Prime, monospace' }}>
          people like me
        </h1>
      </header>
      
      {/* View toggle - only show for owner */}
      {isOwner && (
        <div className="flex justify-center gap-2 mb-8">
          {['Owner', 'Public', 'Dating'].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-1 text-sm rounded-full border transition-colors ${
                view === v 
                  ? 'border-solid border-[#2a2a2a] bg-[#2a2a2a] text-[#F1EEE3]' 
                  : 'border-dashed border-[#aaa] text-[#aaa] hover:border-[#2a2a2a] hover:text-[#2a2a2a]'
              }`}
              style={{ fontFamily: 'Courier Prime, monospace' }}
            >
              {v}
            </button>
          ))}
        </div>
      )}
      
      <main className="max-w-xl mx-auto px-6 pb-24">
        {/* Photo */}
        <div className="w-24 h-24 mx-auto mb-8 rounded-full overflow-hidden border border-dashed border-[#2a2a2a]">
          {profile.photos && profile.photos.length > 0 ? (
            <img src={profile.photos[0]} alt={profile.display_name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl bg-[#F1EEE3]">👤</div>
          )}
        </div>
        
        {/* Name */}
        <h2 className="text-2xl text-center text-[#2a2a2a] mb-1" style={{ fontFamily: 'Courier Prime, monospace' }}>
          {profile.display_name}
        </h2>
        <p className="text-center text-sm text-[#aaa] mb-8" style={{ fontFamily: 'Courier Prime, monospace' }}>
          {profile.location_name || 'Planet Earth'}
        </p>
        
        {/* Bio section */}
        {isOwnerView ? (
          // Owner sees both bios
          <>
            <section className="mb-8">
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-xs text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>Bio (Public)</span>
                <span className="text-xs text-[#aaa]">({profile.visibility})</span>
              </div>
              <p className="text-[#2a2a2a] leading-relaxed" style={{ fontFamily: 'Courier Prime, monospace' }}>
                {profile.bio || 'No bio added'}
              </p>
            </section>
            
            {profile.dating_bio && (
              <section className="mb-8 border-t border-dashed border-[#aaa] pt-6">
                <div className="flex justify-between items-baseline mb-2">
                  <span className="text-xs text-[#8a3a3a]" style={{ fontFamily: 'Courier Prime, monospace' }}>Dating Bio</span>
                  <span className="text-xs text-[#aaa]">(dating only)</span>
                </div>
                <p className="text-[#2a2a2a] leading-relaxed" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  {profile.dating_bio}
                </p>
              </section>
            )}
          </>
        ) : (
          // Public/Dating view
          <section className="mb-12">
            <p className="text-[#2a2a2a] leading-relaxed" style={{ fontFamily: 'Courier Prime, monospace' }}>
              {currentBio || (isDatingView ? 'No dating bio' : 'No bio')}
            </p>
          </section>
        )}
        
        {/* Interests section */}
        <section className="mb-12">
          {isOwnerView && (
            <div className="flex justify-between items-baseline mb-4">
              <span className="text-xs text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                Interests
              </span>
            </div>
          )}
          
          {/* Regular interests */}
          <div className="flex flex-wrap gap-2 mb-4">
            {interestEntries.length > 0 ? (
              interestEntries.map(([label, rating], i) => (
                <span 
                  key={i}
                  className={`px-3 py-1 text-sm rounded-full border ${
                    rating >= 4 
                      ? 'border-solid border-[#2a2a2a] bg-[#2a2a2a] text-[#F1EEE3]' 
                      : 'border-dashed border-[#2a2a2a] text-[#2a2a2a]'
                  }`}
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  {label}
                  {rating === 5 && ' •'}
                </span>
              ))
            ) : (
              <span className="text-sm text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>No interests added</span>
            )}
          </div>
          
          {/* Secret interests - Owner view only */}
          {isOwnerView && profile.secret_interests && profile.secret_interests.length > 0 && (
            <div className="mt-6 pt-4 border-t border-dashed border-[#8a3a3a]">
              <span className="text-xs text-[#8a3a3a] block mb-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                🔒 Secret interests (searchable, never public)
              </span>
              <div className="flex flex-wrap gap-2">
                {profile.secret_interests.map((interest, i) => (
                  <span 
                    key={i}
                    className="px-3 py-1 text-sm rounded-full border border-dashed border-[#8a3a3a] text-[#8a3a3a]"
                    style={{ fontFamily: 'Courier Prime, monospace' }}
                  >
                    {typeof interest === 'string' ? interest : interest.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
        
        {/* Looking for */}
        <section className="mb-12">
          <span className="text-xs text-[#aaa] block mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
            Looking for
          </span>
          <div className="flex gap-2 flex-wrap">
            {lookingForList.map((intent, i) => (
              <span 
                key={i}
                className="px-3 py-1 text-sm border border-dashed border-[#2a2a2a] rounded-full text-[#2a2a2a]"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                {intent}
              </span>
            ))}
          </div>
        </section>
        
        {/* Actions - Owner only */}
        {isOwner && (
          <div className="flex gap-4 pt-8 border-t border-dashed border-[#2a2a2a]">
            <button
              onClick={() => navigate(`/onboarding?edit=${profile.id}`)}
              className="flex-1 py-3 border border-dashed border-[#2a2a2a] rounded text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
              style={{ fontFamily: 'Courier Prime, monospace' }}
            >
              Edit
            </button>
            <button
              onClick={() => navigate('/')}
              className="flex-1 py-3 border border-dashed border-[#2a2a2a] rounded text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
              style={{ fontFamily: 'Courier Prime, monospace' }}
            >
              Done
            </button>
          </div>
        )}
      </main>
    </div>
  )
}

export default Profile