import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, authStore } from '../services/api'
import Navigation from '../components/Navigation'
import { LocationAutocomplete } from '../components/LocationAutocomplete'

// Hand-drawn border for search
const HandDrawnBorder = () => (
  <svg className="hand-drawn-border" viewBox="0 0 500 56" preserveAspectRatio="none">
    <rect x="2" y="2" width="496" height="52" fill="none" stroke="#2a2a2a" strokeWidth="1.2" rx="2" ry="2" style={{ strokeDasharray: '10,5,8,6,12,4,9,7,11,5' }} />
  </svg>
)

const SearchIcon = () => (
  <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="11" cy="11" r="8"/>
    <path d="m21 21-4.35-4.35"/>
  </svg>
)

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M18 6 6 18M6 6l12 12"/>
  </svg>
)

const VisibilityBadge = ({ visibility }) => {
  const colors = {
    public: 'bg-[#2a2a2a] text-[#F1EEE3]',
    invite_only: 'bg-[#8a6a3a] text-[#F1EEE3]',
    secret: 'bg-[#8a3a3a] text-white',
  }
  const labels = {
    public: 'Public',
    invite_only: 'Invite Only',
    secret: 'Secret',
  }
  return (
    <span className={`text-xs px-2 py-1 rounded ${colors[visibility] || colors.public}`} style={{ fontFamily: 'Courier Prime, monospace' }}>
      {labels[visibility] || visibility}
    </span>
  )
}

function Groups() {
  const navigate = useNavigate()
  const [view, setView] = useState('search') // search, create
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState(null)
  const [groups, setGroups] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  
  // Create form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    interests: [],
    newInterest: '',
    visibility: 'public',
    location: '',
    latitude: null,
    longitude: null,
    maxMembers: '',
    requireApproval: false,
    rules: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [createError, setCreateError] = useState(null)
  const [currentProfile, setCurrentProfile] = useState(null)
  
  // Load profile and groups on mount
  useEffect(() => {
    loadProfileAndGroups()
  }, [])
  
  const loadProfileAndGroups = async () => {
    const profileId = authStore.getProfileId()
    
    // Load current profile if signed in
    if (profileId) {
      try {
        const profile = await api.getProfile(profileId)
        setCurrentProfile(profile)
      } catch (err) {
        console.error('Failed to load profile:', err)
      }
    }
    
    // Load groups with profile ID for membership check
    try {
      const data = await api.listGroups(profileId, { limit: 20 })
      setGroups(data)
    } catch (err) {
      console.error('Failed to load groups:', err)
    } finally {
      setIsLoading(false)
    }
  }
  
  const handleSearch = async (e) => {
    if (e) e.preventDefault()
    if (!searchQuery.trim()) return
    
    setIsSearching(true)
    setSearchError(null)
    
    try {
      const profileId = currentProfile?.id || authStore.getProfileId()
      const results = await api.searchGroups(searchQuery, profileId)
      setSearchResults(results)
    } catch (err) {
      setSearchError(err.message)
    } finally {
      setIsSearching(false)
    }
  }
  
  const addInterest = () => {
    if (formData.newInterest.trim() && !formData.interests.find(i => i.label === formData.newInterest.trim())) {
      setFormData({
        ...formData,
        interests: [...formData.interests, { label: formData.newInterest.trim(), rating: 3 }],
        newInterest: ''
      })
    }
  }
  
  const updateInterestRating = (index, rating) => {
    const updated = [...formData.interests]
    updated[index].rating = rating
    setFormData({ ...formData, interests: updated })
  }
  
  const removeInterest = (index) => {
    setFormData({
      ...formData,
      interests: formData.interests.filter((_, i) => i !== index)
    })
  }
  
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addInterest()
    }
  }
  
  const handleCreate = async () => {
    setIsSubmitting(true)
    setCreateError(null)

    const profileId = authStore.getProfileId()
    if (!profileId) {
      setCreateError('You must be signed in to create a group')
      setIsSubmitting(false)
      return
    }

    try {
      const interestsObj = {}
      formData.interests.forEach(i => {
        interestsObj[i.label] = i.rating
      })

      const groupData = {
        name: formData.name,
        description: formData.description,
        interests: interestsObj,
        visibility: formData.visibility,
        location_name: formData.location || null,
        latitude: formData.latitude || null,
        longitude: formData.longitude || null,
        max_members: formData.maxMembers ? parseInt(formData.maxMembers) : null,
        require_approval: formData.requireApproval,
        rules: formData.rules || null,
      }

      await api.createGroup(groupData, profileId)
      
      // Reset and go back to search
      setFormData({
        name: '',
        description: '',
        interests: [],
        newInterest: '',
        visibility: 'public',
        location: '',
        latitude: null,
        longitude: null,
        maxMembers: '',
        requireApproval: false,
        rules: '',
      })
      setView('search')
      loadGroups() // Refresh list
    } catch (err) {
      setCreateError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }
  
  const handleJoin = async (groupId) => {
    const profileId = currentProfile?.id || authStore.getProfileId()
    if (!profileId) {
      alert('Please sign in to join groups')
      return
    }
    try {
      await api.joinGroup(groupId, profileId)
      alert('Join request sent!')
      // Refresh search results
      if (searchResults) {
        handleSearch()
      }
      loadProfileAndGroups()
    } catch (err) {
      alert(err.message)
    }
  }
  
  const handleGroupClick = (groupId) => {
    navigate(`/groups/${groupId}`)
  }
  
  const handleSignOut = () => {
    authStore.clear()
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-[#F1EEE3]">
      <Navigation 
        onSignOut={handleSignOut}
        onSignIn={() => navigate('/?signin=true')}
        onSignUp={() => navigate('/?signup=true')}
        profile={currentProfile}
      />
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 flex justify-between items-center px-6 py-4 z-50 bg-[#F1EEE3]/80 backdrop-blur-sm">
        <button 
          onClick={() => navigate('/')}
          className="text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          ← Home
        </button>
        <h1 className="text-xl tracking-[0.15em] text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
          groups
        </h1>
        <div className="flex gap-4">
          <button 
            onClick={() => setView('search')}
            className={`text-sm transition-colors ${view === 'search' ? 'text-[#2a2a2a] border-b border-[#2a2a2a]' : 'text-[#5a5a5a] hover:text-[#2a2a2a]'}`}
            style={{ fontFamily: 'Courier Prime, monospace' }}
          >
            Search
          </button>
          <button 
            onClick={() => setView('create')}
            className={`text-sm transition-colors ${view === 'create' ? 'text-[#2a2a2a] border-b border-[#2a2a2a]' : 'text-[#5a5a5a] hover:text-[#2a2a2a]'}`}
            style={{ fontFamily: 'Courier Prime, monospace' }}
          >
            Create
          </button>
        </div>
      </header>
      
      <main className="max-w-2xl mx-auto px-6 pt-24 pb-12">
        {view === 'search' ? (
          <>
            {/* Search */}
            <div className="mb-8">
              <form onSubmit={handleSearch} className="search-wrapper" style={{ height: '56px' }}>
                <HandDrawnBorder />
                <SearchIcon />
                <input 
                  type="text" 
                  className="search-input" 
                  placeholder="Search for groups..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </form>
            </div>
            
            {/* Search Results */}
            {(isSearching || searchError || searchResults) && (
              <div className="mb-8">
                {isSearching && (
                  <p className="text-center text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    Searching...
                  </p>
                )}
                {searchError && (
                  <p className="text-center text-[#8a3a3a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    Error: {searchError}
                  </p>
                )}
                {searchResults && searchResults.results && (
                  <div className="space-y-4">
                    <p className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      Found {searchResults.total_found} groups
                    </p>
                    {searchResults.results.map((result) => (
                      <div key={result.group.id} className="border border-dashed border-[#2a2a2a] rounded-lg p-4 cursor-pointer hover:bg-[#2a2a2a]/5 transition-colors" onClick={() => handleGroupClick(result.group.id)}>
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-lg font-medium text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            {result.group.name}
                          </h3>
                          <VisibilityBadge visibility={result.group.visibility} />
                        </div>
                        <p className="text-sm text-[#5a5a5a] mb-3 line-clamp-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                          {result.group.description}
                        </p>
                        <div className="flex justify-between items-center">
                          <div className="flex gap-2 flex-wrap">
                            {Object.entries(result.group.interests || {}).slice(0, 5).map(([label, rating]) => (
                              <span key={label} className="text-xs text-[#5a5a5a] border border-dashed border-[#aaa] rounded px-2 py-1" style={{ fontFamily: 'Courier Prime, monospace' }}>
                                {label}
                              </span>
                            ))}
                          </div>
                          <span className="text-xs text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            {result.group.member_count || 0} members
                          </span>
                        </div>
                        {result.group.is_member ? (
                          <span className="mt-3 inline-block text-sm text-[#2a2a2a] border border-dashed border-[#2a2a2a] rounded px-4 py-2 bg-[#2a2a2a] text-[#F1EEE3]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            ✓ Member
                          </span>
                        ) : result.group.membership_status === 'pending' ? (
                          <span className="mt-3 inline-block text-sm text-[#8a6a3a] border border-dashed border-[#8a6a3a] rounded px-4 py-2 bg-[#8a6a3a]/10" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            ⏳ Pending Approval
                          </span>
                        ) : (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleJoin(result.group.id); }}
                            className="mt-3 text-sm border border-dashed border-[#2a2a2a] rounded px-4 py-2 hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
                            style={{ fontFamily: 'Courier Prime, monospace' }}
                          >
                            Join Group
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            
            {/* Recent Groups */}
            {!searchResults && (
              <div>
                <h2 className="text-lg text-[#2a2a2a] mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Recent Groups
                </h2>
                {isLoading ? (
                  <p className="text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>Loading...</p>
                ) : groups.length === 0 ? (
                  <p className="text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    No groups yet. Be the first to create one!
                  </p>
                ) : (
                  <div className="space-y-4">
                    {groups.map((group) => (
                      <div key={group.id} className="border border-dashed border-[#2a2a2a] rounded-lg p-4 cursor-pointer hover:bg-[#2a2a2a]/5 transition-colors" onClick={() => handleGroupClick(group.id)}>
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-lg font-medium text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            {group.name}
                          </h3>
                          <VisibilityBadge visibility={group.visibility} />
                        </div>
                        <p className="text-sm text-[#5a5a5a] mb-3 line-clamp-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                          {group.description}
                        </p>
                        <div className="flex justify-between items-center">
                          <div className="flex gap-2 flex-wrap">
                            {Object.entries(group.interests || {}).slice(0, 5).map(([label]) => (
                              <span key={label} className="text-xs text-[#5a5a5a] border border-dashed border-[#aaa] rounded px-2 py-1" style={{ fontFamily: 'Courier Prime, monospace' }}>
                                {label}
                              </span>
                            ))}
                          </div>
                          <span className="text-xs text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            {group.member_count || 0} members
                          </span>
                        </div>
                        {group.is_member ? (
                          <span className="mt-3 inline-block text-sm text-[#2a2a2a] border border-dashed border-[#2a2a2a] rounded px-4 py-2 bg-[#2a2a2a] text-[#F1EEE3]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            ✓ Member
                          </span>
                        ) : group.membership_status === 'pending' ? (
                          <span className="mt-3 inline-block text-sm text-[#8a6a3a] border border-dashed border-[#8a6a3a] rounded px-4 py-2 bg-[#8a6a3a]/10" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            ⏳ Pending Approval
                          </span>
                        ) : (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleJoin(group.id); }}
                            className="mt-3 text-sm border border-dashed border-[#2a2a2a] rounded px-4 py-2 hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
                            style={{ fontFamily: 'Courier Prime, monospace' }}
                          >
                            Join Group
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* Create Group Form */
          <div className="space-y-8">
            <section>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>1</span>
                <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Group name
                </label>
              </div>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="NYC Solana Devs"
                className="w-full bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 text-lg outline-none focus:border-solid"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              />
            </section>
            
            <section>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>2</span>
                <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Description
                </label>
              </div>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="A group for developers building on Solana in NYC..."
                rows={4}
                className="w-full bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 outline-none focus:border-solid resize-none"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              />
            </section>
            
            <section>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>3</span>
                <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Interests
                </label>
              </div>
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={formData.newInterest}
                  onChange={(e) => setFormData({...formData, newInterest: e.target.value})}
                  onKeyPress={handleKeyPress}
                  placeholder="solidity, hiking, meditation..."
                  className="flex-1 bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 outline-none focus:border-solid"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                />
                <button
                  onClick={addInterest}
                  className="px-3 py-1 border border-dashed border-[#2a2a2a] rounded text-sm hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  +
                </button>
              </div>
              {formData.interests.length > 0 && (
                <div className="space-y-4">
                  {formData.interests.map((interest, index) => (
                    <div key={index} className="group">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                          {interest.label}
                        </span>
                        <button
                          onClick={() => removeInterest(index)}
                          className="text-[#aaa] hover:text-[#8a3a3a] text-sm"
                        >
                          ×
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>mild</span>
                        <input
                          type="range"
                          min="1"
                          max="5"
                          value={interest.rating}
                          onChange={(e) => updateInterestRating(index, parseInt(e.target.value))}
                          className="flex-1 h-1 bg-[#ddd] appearance-none cursor-pointer"
                          style={{ background: `linear-gradient(to right, #2a2a2a ${(interest.rating - 1) * 25}%, #ddd ${(interest.rating - 1) * 25}%)` }}
                        />
                        <span className="text-xs text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>core</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
            
            <section>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>4</span>
                <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Visibility
                </label>
              </div>
              <div className="flex gap-3 flex-wrap">
                {['public', 'invite_only', 'secret'].map((v) => (
                  <button
                    key={v}
                    onClick={() => setFormData({...formData, visibility: v})}
                    className={`px-4 py-2 border border-dashed border-[#2a2a2a] rounded-full text-sm capitalize transition-colors ${
                      formData.visibility === v 
                        ? 'bg-[#2a2a2a] text-[#F1EEE3]' 
                        : 'hover:bg-[#2a2a2a] hover:text-[#F1EEE3]'
                    }`}
                    style={{ fontFamily: 'Courier Prime, monospace' }}
                  >
                    {v.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#5a5a5a] mt-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                {formData.visibility === 'public' && 'Anyone can find and join this group'}
                {formData.visibility === 'invite_only' && 'Visible in search, but requires approval to join'}
                {formData.visibility === 'secret' && 'Only visible to invited members'}
              </p>
            </section>
            
            <section>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>5</span>
                <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Location (optional)
                </label>
              </div>
              <LocationAutocomplete
                value={formData.location}
                onChange={(name, lat, lon) => setFormData({...formData, location: name, latitude: lat, longitude: lon})}
                placeholder="Start typing a city..."
              />
            </section>
            
            <section>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>6</span>
                <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Max members (optional)
                </label>
              </div>
              <input
                type="number"
                value={formData.maxMembers}
                onChange={(e) => setFormData({...formData, maxMembers: e.target.value})}
                placeholder="Leave blank for unlimited"
                min="2"
                className="w-full bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 outline-none focus:border-solid"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              />
            </section>
            
            <section>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>7</span>
                <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Rules (optional)
                </label>
              </div>
              <textarea
                value={formData.rules}
                onChange={(e) => setFormData({...formData, rules: e.target.value})}
                placeholder="Be kind. No spam."
                rows={3}
                className="w-full bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 outline-none focus:border-solid resize-none"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              />
            </section>
            
            {createError && (
              <div className="p-4 border border-dashed border-[#8a3a3a] rounded bg-[#fff5f5] text-[#8a3a3a] text-sm" style={{ fontFamily: 'Courier Prime, monospace' }}>
                {createError}
              </div>
            )}
            
            <div className="pt-8 border-t border-dashed border-[#2a2a2a]">
              <button
                onClick={handleCreate}
                disabled={isSubmitting || !formData.name || !formData.description}
                className="w-full py-3 border border-dashed border-[#2a2a2a] rounded text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                {isSubmitting ? 'Creating...' : 'Create Group'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default Groups
