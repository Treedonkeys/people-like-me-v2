import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { api, authStore } from '../services/api'
import { LocationAutocomplete } from '../components/LocationAutocomplete'
import ChatButton from '../components/ChatButton'
import Navigation from '../components/Navigation'
import SecretMatchBanner from '../components/SecretMatchBanner'
import { ConnectButton } from '../components/ConnectButton'
import { DMFeeSettings } from '../components/DMFeeSettings'

function Profile() {
  const navigate = useNavigate()
  const location = useLocation()
  const [view, setView] = useState('Owner')
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showLocationEdit, setShowLocationEdit] = useState(false)
  const [newLocation, setNewLocation] = useState('')
  const [searchVisibility, setSearchVisibility] = useState('both')
  const [showVisibilityEdit, setShowVisibilityEdit] = useState(false)
  
  const queryParams = new URLSearchParams(location.search)
  const urlProfileId = queryParams.get('id')
  const storedId = authStore.getProfileId()
  console.log('Profile page: urlProfileId=', urlProfileId, 'storedId=', storedId)
  const isOwnProfile = !urlProfileId || urlProfileId === storedId
  
  useEffect(() => {
    const loadProfile = async () => {
      const profileId = urlProfileId || storedId
      console.log('Profile effect: profileId=', profileId)
      if (!profileId) {
        console.log('No profileId, navigating to onboarding')
        navigate('/onboarding')
        return
      }
      
      try {
        const data = await api.getProfile(profileId)
        setProfile(data)
        setNewLocation(data.location_name || '')
        setSearchVisibility(data.search_visibility || 'both')
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    
    loadProfile()
  }, [navigate, urlProfileId, storedId])
  
  const handleLocationUpdate = async (name, lat, lon) => {
    try {
      await api.updateProfile(profile.id, { 
        location_name: name,
        latitude: lat,
        longitude: lon
      })
      setProfile({ ...profile, location_name: name, latitude: lat, longitude: lon })
      setShowLocationEdit(false)
    } catch (err) {
      setError(err.message)
    }
  }
  
  const handleVisibilityUpdate = async (newVisibility) => {
    try {
      await api.updateProfile(profile.id, { search_visibility: newVisibility })
      setSearchVisibility(newVisibility)
      setProfile({ ...profile, search_visibility: newVisibility })
      setShowVisibilityEdit(false)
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
  
  // Parse interests with visibility - handle multiple formats
  let allInterests = []
  if (Array.isArray(profile.interests)) {
    allInterests = profile.interests.map(i => {
      if (typeof i === 'string') {
        return { label: i, rating: 3, visibility: 'public' }
      }
      return { 
        label: i.label || 'Unknown', 
        rating: i.rating || 3, 
        visibility: i.visibility || 'public' 
      }
    })
  } else if (profile.interests && typeof profile.interests === 'object') {
    // Legacy dict format: { "interest": rating }
    allInterests = Object.entries(profile.interests).map(([label, data]) => {
      if (typeof data === 'object') {
        return { label, rating: data.rating || 3, visibility: data.visibility || 'public' }
      }
      return { label, rating: data, visibility: 'public' }
    })
  }
  
  // Filter interests by visibility
  const publicInterests = allInterests.filter(i => (i.visibility || 'public') === 'public')
  const datingInterests = allInterests.filter(i => i.visibility === 'dating')
  
  const handleSignOut = () => {
    authStore.clear()
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-[#F1EEE3]">
      <Navigation 
        profile={isOwnProfile ? profile : null}
        onSignOut={handleSignOut}
        onSignIn={() => navigate('/?signin=true')}
        onSignUp={() => navigate('/?signup=true')}
      />
      {/* Header */}
      <header className="relative pt-12 pb-6 px-6">
        <button 
          onClick={() => navigate('/')}
          className="absolute left-6 top-12 text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors z-50"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          ← Home
        </button>
        
        {/* Location */}
        {isOwnProfile ? (
          showLocationEdit ? (
            <div className="absolute right-6 top-12 flex items-center gap-2 z-50">
              <div className="w-48">
                <LocationAutocomplete
                  value={newLocation}
                  onChange={handleLocationUpdate}
                  placeholder="Planet Earth"
                />
              </div>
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
        
        <h1 className="text-2xl tracking-[0.15em] text-[#2a2a2a] text-center relative z-10" style={{ fontFamily: 'Courier Prime, monospace' }}>
          people like me
        </h1>
      </header>
      
      {/* View toggle - only show for owner (just Owner and Public) */}
      {isOwner && (
        <div className="flex justify-center gap-2 mb-8">
          {['Owner', 'Public'].map((v) => (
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
        <p className="text-center text-sm text-[#aaa] mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
          {profile.location_name || 'Planet Earth'}
        </p>
        
        {/* Secret match banner for other users' profiles */}
        {!isOwnProfile && storedId && (
          <SecretMatchBanner 
            profileId={storedId} 
            otherProfileId={profile.id} 
          />
        )}
        
        {/* Connect button for other users' profiles */}
        {!isOwnProfile && storedId && (
          <div className="flex justify-center mb-4">
            <ConnectButton targetId={profile.id} />
          </div>
        )}
        
        {/* Message button for other users' profiles */}
        {!isOwnProfile && (
          <div className="flex justify-center mb-8">
            <ChatButton 
              profileId={profile.id} 
              displayName={profile.display_name}
              dmFeeCents={profile.dm_fee_cents}
            />
          </div>
        )}
        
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
            

          </>
        ) : (
          // Public/Dating view
          <section className="mb-12">
            <p className="text-[#2a2a2a] leading-relaxed" style={{ fontFamily: 'Courier Prime, monospace' }}>
              {profile.bio || 'No bio'}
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
          
          {/* Public interests - shown to everyone, including dating view */}
          {publicInterests.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {publicInterests.map((interest, i) => (
                <span 
                  key={i}
                  className={`px-3 py-1 text-sm rounded-full border ${
                    interest.rating >= 4 
                      ? 'border-solid border-[#2a2a2a] bg-[#2a2a2a] text-[#F1EEE3]' 
                      : 'border-dashed border-[#2a2a2a] text-[#2a2a2a]'
                  }`}
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  {interest.label}
                  {interest.rating === 5 && ' •'}
                </span>
              ))}
            </div>
          )}
          
          {/* Dating interests - shown in Public view with note, or Owner view with label */}
          {datingInterests.length > 0 && (
            <div className={`flex flex-wrap gap-2 mb-4 ${isOwnerView ? 'pt-4 border-t border-dashed border-[#8a3a3a]' : ''}`}>
              {isOwnerView ? (
                <span className="w-full text-xs text-[#8a3a3a] mb-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  💕 Dating-only interests (only visible when searching for dates)
                </span>
              ) : (
                <span className="w-full text-xs text-[#8a3a3a] mb-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  💕 Only visible when searching for dates
                </span>
              )}
              {datingInterests.map((interest, i) => (
                <span 
                  key={i}
                  className={`px-3 py-1 text-sm rounded-full border ${
                    interest.rating >= 4 
                      ? 'border-solid border-[#8a3a3a] bg-[#8a3a3a] text-white' 
                      : 'border-dashed border-[#8a3a3a] text-[#8a3a3a]'
                  }`}
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  {interest.label}
                  {interest.rating === 5 && ' •'}
                </span>
              ))}
            </div>
          )}
          
          {publicInterests.length === 0 && datingInterests.length === 0 && (
            <span className="text-sm text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>No interests added</span>
          )}
          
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
            {lookingForList.map((intent, i) => {
              const labels = {
                'friends': '🤝 Friends',
                'dates': '💕 Dates', 
                'co-living': '🏠 Co-living',
                'co-working': '💻 Co-working',
                'collaborators': '🤲 Collaborators'
              }
              const label = labels[intent] || intent
              return (
                <span 
                  key={i}
                  className="px-3 py-1 text-sm border border-dashed border-[#2a2a2a] rounded-full text-[#2a2a2a]"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  {label}
                </span>
              )
            })}
          </div>
        </section>
        
        {/* Search Visibility - Owner only */}
        {isOwner && (
          <section className="mb-12">
            <span className="text-xs text-[#aaa] block mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
              Show up in searches for
            </span>
            
            {showVisibilityEdit ? (
              <div className="space-y-2">
                {[
                  { value: 'friends', label: '🤝 Friends only', desc: 'Only appear when people search for friends' },
                  { value: 'dates', label: '💕 Dates only', desc: 'Only appear when people search for dates' },
                  { value: 'both', label: '🌍 Both', desc: 'Appear in friend and dating searches' }
                ].map((option) => (
                  <label 
                    key={option.value}
                    className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                      searchVisibility === option.value 
                        ? 'border-[#2a2a2a] bg-[#2a2a2a]/5' 
                        : 'border-dashed border-[#aaa] hover:border-[#2a2a2a]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="searchVisibility"
                      value={option.value}
                      checked={searchVisibility === option.value}
                      onChange={(e) => handleVisibilityUpdate(e.target.value)}
                      className="sr-only"
                    />
                    <span className="text-lg">{option.label.split(' ')[0]}</span>
                    <div>
                      <div className="font-medium text-[#2a2a2a] text-sm" style={{ fontFamily: 'Courier Prime, monospace' }}>
                        {option.label.split(' ').slice(1).join(' ')}
                      </div>
                      <div className="text-xs text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                        {option.desc}
                      </div>
                    </div>
                  </label>
                ))}
                <button
                  onClick={() => setShowVisibilityEdit(false)}
                  className="text-xs text-[#5a5a5a] hover:text-[#2a2a2a] mt-2"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg">
                    {searchVisibility === 'friends' && '🤝'}
                    {searchVisibility === 'dates' && '💕'}
                    {searchVisibility === 'both' && '🌍'}
                  </span>
                  <span className="text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    {searchVisibility === 'friends' && 'Friends only'}
                    {searchVisibility === 'dates' && 'Dates only'}
                    {searchVisibility === 'both' && 'Both friends and dates'}
                  </span>
                </div>
                <button
                  onClick={() => setShowVisibilityEdit(true)}
                  className="text-xs text-[#5a5a5a] hover:text-[#2a2a2a] border-b border-dashed border-transparent hover:border-[#2a2a2a]"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  Change
                </button>
              </div>
            )}
          </section>
        )}
        
        {/* DM Fee Settings - Owner only */}
        {isOwner && (
          <section className="mb-12 pt-8 border-t border-dashed border-[#aaa]">
            <DMFeeSettings 
              profile={profile}
              onUpdate={() => {
                // Reload profile after update
                api.getProfile(profile.id).then(data => setProfile(data))
              }}
            />
          </section>
        )}
        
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