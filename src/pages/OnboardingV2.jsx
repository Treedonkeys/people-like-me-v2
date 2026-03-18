import React, { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { api, authStore } from '../services/api'
import { LocationAutocomplete } from '../components/LocationAutocomplete'
import Navigation from '../components/Navigation'
import { processSecretInterestsForSave, getWalletSignature } from '../utils/crypto'

// Tooltip component
const Tooltip = ({ text }) => {
  const [show, setShow] = useState(false)
  return (
    <span 
      className="relative inline-block ml-2"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <span className="text-xs text-[#aaa] cursor-help border border-dashed border-[#aaa] rounded-full w-4 h-4 inline-flex items-center justify-center hover:text-[#2a2a2a] hover:border-[#2a2a2a]">
        ?
      </span>
      {show && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-[#2a2a2a] text-[#F1EEE3] text-xs rounded max-w-[250px] whitespace-normal text-center z-10" style={{ fontFamily: 'Courier Prime, monospace' }}>
          {text}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#2a2a2a]"></span>
        </span>
      )}
    </span>
  )
}

// Card component with lighter border and soft shadow like nano banana image
const Card = ({ children, className = '' }) => (
  <div className={`bg-[#F1EEE3] border border-[#8a8a7a] rounded-lg p-6 ${className}`} 
       style={{ 
         boxShadow: '6px 6px 12px rgba(138, 138, 122, 0.15), 2px 2px 4px rgba(138, 138, 122, 0.1)',
         borderColor: '#9a9a8a'
       }}>
    {children}
  </div>
)

// Progress bar
const ProgressBar = ({ current, total }) => {
  const steps = Array.from({ length: total }, (_, i) => i + 1)
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {steps.map((step) => (
        <div
          key={step}
          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
            step === current
              ? 'bg-[#2a2a2a] text-[#F1EEE3]'
              : step < current
              ? 'bg-[#2a2a2a]/20 text-[#2a2a2a]'
              : 'border border-dashed border-[#aaa] text-[#aaa]'
          }`}
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          {step}
        </div>
      ))}
    </div>
  )
}

// Importance meter for interests
const ImportanceMeter = ({ rating, onChange }) => {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((level) => (
        <button
          key={level}
          onClick={() => onChange(level)}
          className={`w-6 h-6 rounded border transition-colors ${
            level <= rating
              ? 'bg-[#2a2a2a] border-[#2a2a2a]'
              : 'border-[#aaa] hover:border-[#2a2a2a]'
          }`}
        >
          {level === 5 && level <= rating && (
            <span className="text-[8px] text-[#F1EEE3]">★</span>
          )}
        </button>
      ))}
    </div>
  )
}

function OnboardingV2() {
  const navigate = useNavigate()
  const location = useLocation()
  const fileInputRef = useRef(null)
  
  const queryParams = new URLSearchParams(location.search)
  const editProfileId = queryParams.get('edit')
  const isEditMode = !!editProfileId
  
  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(isEditMode)
  const [error, setError] = useState(null)
  
  // Form data
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    bio: '',
    interests: [],
    newInterest: '',
    secretInterests: [],
    newSecretInterest: '',
    showSecretInterests: false,
    lookingFor: ['friends'],
    searchVisibility: 'both'  // friends, dates, or both
  })
  const [photos, setPhotos] = useState([])
  
  // Load profile in edit mode
  useEffect(() => {
    if (isEditMode) {
      const loadProfile = async () => {
        try {
          const profile = await api.getProfile(editProfileId)
          
          const interestsArray = Array.isArray(profile.interests) 
            ? profile.interests.map(i => ({
                label: i.label || i,
                rating: i.rating || 3,
                visibility: i.visibility || 'public'
              }))
            : Object.entries(profile.interests || {}).map(([label, data]) => ({
                label,
                rating: typeof data === 'object' ? data.rating : data,
                visibility: typeof data === 'object' ? data.visibility : 'public'
              }))
          
          const secretInterestsArray = (profile.secret_interests || []).map(s => 
            typeof s === 'string' 
              ? { label: s, rating: 3 } 
              : { label: s.label || s, rating: s.rating || 3 }
          )
          
          setFormData({
            name: profile.display_name || '',
            location: profile.location_name || '',
            bio: profile.bio || '',
            interests: interestsArray,
            newInterest: '',
            secretInterests: secretInterestsArray,
            newSecretInterest: '',
            showSecretInterests: secretInterestsArray.length > 0,
            lookingFor: profile.looking_for || [profile.search_intent] || ['friends'],
            searchVisibility: profile.search_visibility || 'both'
          })
          
          if (profile.photos && profile.photos.length > 0) {
            setPhotos(profile.photos.map((url, i) => ({
              id: `existing-${i}`,
              url,
              name: `Photo ${i + 1}`
            })))
          }
          
          setIsLoading(false)
        } catch (err) {
          setError(err.message)
          setIsLoading(false)
        }
      }
      
      loadProfile()
    }
  }, [isEditMode, editProfileId])
  
  // Interest handlers
  const addInterest = () => {
    if (formData.newInterest.trim() && !formData.interests.find(i => i.label === formData.newInterest.trim())) {
      setFormData({
        ...formData,
        interests: [...formData.interests, { 
          label: formData.newInterest.trim(), 
          rating: 3,
          visibility: 'public'
        }],
        newInterest: ''
      })
    }
  }
  
  const updateInterestRating = (index, rating) => {
    const updated = [...formData.interests]
    updated[index].rating = rating
    setFormData({ ...formData, interests: updated })
  }
  
  const toggleInterestVisibility = (index) => {
    const updated = [...formData.interests]
    updated[index].visibility = updated[index].visibility === 'dating' ? 'public' : 'dating'
    setFormData({ ...formData, interests: updated })
  }
  
  const removeInterest = (index) => {
    setFormData({
      ...formData,
      interests: formData.interests.filter((_, i) => i !== index)
    })
  }
  
  const addSecretInterest = () => {
    if (formData.newSecretInterest.trim() && !formData.secretInterests.find(i => i.label === formData.newSecretInterest.trim())) {
      setFormData({
        ...formData,
        secretInterests: [...formData.secretInterests, { 
          label: formData.newSecretInterest.trim(), 
          rating: 3
        }],
        newSecretInterest: ''
      })
    }
  }
  
  const removeSecretInterest = (index) => {
    setFormData({
      ...formData,
      secretInterests: formData.secretInterests.filter((_, i) => i !== index)
    })
  }
  
  // Photo handlers
  const handlePhotoClick = () => {
    fileInputRef.current?.click()
  }
  
  const handlePhotoChange = (e) => {
    const files = Array.from(e.target.files)
    if (files.length > 0) {
      const newPhotos = files.map(file => ({
        id: Date.now() + Math.random(),
        name: file.name,
        url: URL.createObjectURL(file),
        file: file
      }))
      setPhotos(prev => [...prev, ...newPhotos].slice(0, 6))
    }
  }
  
  const removePhoto = (id) => {
    setPhotos(prev => prev.filter(p => p.id !== id))
  }
  
  // Submit
  const handleSubmit = async () => {
    setIsSubmitting(true)
    setError(null)
    
    try {
      // Encrypt secret interests before sending
      let encryptedSecretInterests = []
      if (formData.secretInterests.length > 0) {
        const walletSig = await getWalletSignature()
        encryptedSecretInterests = await processSecretInterestsForSave(
          formData.secretInterests,
          walletSig
        )
      }
      
      const profileData = {
        display_name: formData.name,
        bio: formData.bio,
        location_name: formData.location,
        interests: formData.interests.map(i => ({
          label: i.label,
          rating: i.rating,
          visibility: i.visibility || 'public'
        })),
        secret_interests: encryptedSecretInterests,
        search_visibility: formData.searchVisibility,
        search_intent: formData.lookingFor[0] || 'friends',
        looking_for: formData.lookingFor,
        photos: photos.map(p => p.url).filter(url => url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:'))
      }
      
      const walletAddress = localStorage.getItem('plm_wallet_address')
      if (walletAddress) {
        profileData.wallet_address = walletAddress
      }

      if (isEditMode) {
        await api.updateProfile(editProfileId, profileData)
        navigate('/profile')
      } else {
        const profile = await api.createProfile(profileData)
        authStore.setProfileId(profile.id)
        localStorage.removeItem('plm_wallet_address')
        navigate('/profile')
      }
    } catch (err) {
      const errorMessage = err.message || String(err) || 'Unknown error'
      setError(errorMessage)
      setIsSubmitting(false)
    }
  }
  
  const handleSignOut = () => {
    authStore.clear()
    navigate('/')
  }
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F1EEE3] flex items-center justify-center">
        <p style={{ fontFamily: 'Courier Prime, monospace' }}>Loading profile...</p>
      </div>
    )
  }
  
  const totalSteps = 5
  
  return (
    <div className="min-h-screen bg-[#F1EEE3]">
      <Navigation 
        onSignOut={handleSignOut}
        onSignIn={() => navigate('/?signin=true')}
        onSignUp={() => navigate('/?signup=true')}
      />
      
      <div className="pt-24 pb-12 px-4 max-w-2xl mx-auto">
        {/* Header */}
        <header className="text-center mb-8">
          <h1 className="text-2xl tracking-[0.15em] text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
            {isEditMode ? 'Edit Profile' : 'Get Started'}
          </h1>
          <p className="text-sm text-[#5a5a5a] mt-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
            {isEditMode ? 'Update your profile' : 'people like me'}
          </p>
        </header>
        
        {/* Progress */}
        {!isEditMode && <ProgressBar current={step} total={totalSteps} />}
        
        {/* Error */}
        {error && (
          <div className="mb-6 p-4 border border-dashed border-[#8a3a3a] rounded bg-[#fff5f5] text-[#8a3a3a] text-sm" style={{ fontFamily: 'Courier Prime, monospace' }}>
            {error}
          </div>
        )}
        
        {/* Step 1: Basic Info */}
        {(isEditMode || step === 1) && (
          <div className="space-y-4 mb-8">
            <Card>
              <h2 className="text-lg text-[#2a2a2a] mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
                What should we call you?
              </h2>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="Your name"
                className="w-full bg-transparent border-b border-dashed border-[#9a9a8a] pb-2 text-lg outline-none focus:border-[#2a2a2a]"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              />
            </Card>
            
            <Card>
              <h2 className="text-lg text-[#2a2a2a] mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
                Where are you?
              </h2>
              <LocationAutocomplete
                value={formData.location}
                onChange={(name) => setFormData({...formData, location: name})}
                placeholder="Start typing (e.g., Charlotte, NC)"
              />
            </Card>
            
            {!isEditMode && (
              <div className="flex justify-end">
                <button
                  onClick={() => setStep(2)}
                  disabled={!formData.name}
                  className="px-6 py-2 border border-dashed border-[#2a2a2a] rounded-lg text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors disabled:opacity-50"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
        
        {/* Step 2: About You */}
        {(isEditMode || step === 2) && (
          <div className="space-y-4 mb-8">
            <Card>
              <h2 className="text-lg text-[#2a2a2a] mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
                Tell us about you
              </h2>
              <textarea
                value={formData.bio}
                onChange={(e) => setFormData({...formData, bio: e.target.value})}
                placeholder="I'm a solidity dev who climbs rocks and plays banjo..."
                rows={4}
                className="w-full bg-transparent border-b border-dashed border-[#9a9a8a] pb-2 outline-none focus:border-[#2a2a2a] resize-none"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              />
            </Card>
            
            {!isEditMode && (
              <div className="flex justify-between">
                <button
                  onClick={() => setStep(1)}
                  className="px-6 py-2 border border-dashed border-[#aaa] rounded-lg text-[#5a5a5a] hover:border-[#2a2a2a] hover:text-[#2a2a2a] transition-colors"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  ← Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={!formData.bio}
                  className="px-6 py-2 border border-dashed border-[#2a2a2a] rounded-lg text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors disabled:opacity-50"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
        
        {/* Step 3: Interests */}
        {(isEditMode || step === 3) && (
          <div className="space-y-4 mb-8">
            <Card>
              <h2 className="text-lg text-[#2a2a2a] mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
                What are you into?
              </h2>
              
              {/* Add interest */}
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={formData.newInterest}
                  onChange={(e) => setFormData({...formData, newInterest: e.target.value})}
                  onKeyPress={(e) => e.key === 'Enter' && addInterest()}
                  placeholder="solidity, climbing, banjo..."
                  className="flex-1 bg-transparent border-b border-dashed border-[#9a9a8a] pb-2 outline-none focus:border-[#2a2a2a]"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                />
                <button
                  onClick={addInterest}
                  disabled={!formData.newInterest.trim()}
                  className="px-3 py-1 border border-dashed border-[#9a9a8a] rounded hover:bg-[#2a2a2a] hover:text-[#F1EEE3] hover:border-[#2a2a2a] transition-colors disabled:opacity-50"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  +
                </button>
              </div>
              
              {/* Legend */}
              <div className="flex gap-4 text-xs text-[#5a5a5a] mb-3" style={{ fontFamily: 'Courier Prime, monospace' }}>
                <span>👁 = Public</span>
                <span>💕 = Dating only</span>
              </div>
              
              {/* Interest list */}
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {formData.interests.map((interest, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      {interest.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <ImportanceMeter 
                        rating={interest.rating} 
                        onChange={(r) => updateInterestRating(index, r)} 
                      />
                      <button
                        onClick={() => toggleInterestVisibility(index)}
                        className={`text-xs px-2 py-1 rounded border transition-colors ${
                          interest.visibility === 'dating'
                            ? 'border-[#8a3a3a] text-[#8a3a3a] bg-[#8a3a3a]/10'
                            : 'border-[#2a2a2a] text-[#2a2a2a]'
                        }`}
                        style={{ fontFamily: 'Courier Prime, monospace' }}
                        title={interest.visibility === 'dating' ? 'Dating only' : 'Public'}
                      >
                        {interest.visibility === 'dating' ? '💕' : '👁'}
                      </button>
                      <button
                        onClick={() => removeInterest(index)}
                        className="text-[#aaa] hover:text-[#8a3a3a] px-2"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
            
            {/* Secret Interests - Optional */}
            {!formData.showSecretInterests ? (
              <Card>
                <button
                  onClick={() => setFormData({...formData, showSecretInterests: true})}
                  className="flex items-center gap-2 text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  <span className="w-6 h-6 rounded-full border border-dashed border-[#aaa] flex items-center justify-center text-xs">+</span>
                  <span>Secret interests</span>
                  <Tooltip text="Hidden from your profile, but searchable" />
                </button>
              </Card>
            ) : (
              <Card className="border-[#8a3a3a]">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg text-[#8a3a3a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    Secret interests
                  </h2>
                  <button
                    onClick={() => setFormData({...formData, showSecretInterests: false, secretInterests: []})}
                    className="text-xs text-[#aaa] hover:text-[#8a3a3a]"
                  >
                    Remove
                  </button>
                </div>
                
                <div className="flex gap-2 mb-4">
                  <input
                    type="text"
                    value={formData.newSecretInterest}
                    onChange={(e) => setFormData({...formData, newSecretInterest: e.target.value})}
                    onKeyPress={(e) => e.key === 'Enter' && addSecretInterest()}
                    placeholder="Hidden interests..."
                    className="flex-1 bg-transparent border-b border-dashed border-[#b08080] pb-2 outline-none focus:border-[#8a3a3a]"
                    style={{ fontFamily: 'Courier Prime, monospace' }}
                  />
                  <button
                    onClick={addSecretInterest}
                    disabled={!formData.newSecretInterest.trim()}
                    className="px-3 py-1 border border-dashed border-[#b08080] rounded hover:bg-[#8a3a3a] hover:text-white hover:border-[#8a3a3a] transition-colors disabled:opacity-50"
                    style={{ fontFamily: 'Courier Prime, monospace' }}
                  >
                    +
                  </button>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {formData.secretInterests.map((interest, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1 px-3 py-1 border border-dashed border-[#8a3a3a] rounded text-[#8a3a3a] text-sm"
                      style={{ fontFamily: 'Courier Prime, monospace' }}
                    >
                      {interest.label}
                      <button
                        onClick={() => removeSecretInterest(index)}
                        className="text-[#8a3a3a]/50 hover:text-[#8a3a3a]"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </Card>
            )}
            
            {!isEditMode && (
              <div className="flex justify-between">
                <button
                  onClick={() => setStep(2)}
                  className="px-6 py-2 border border-dashed border-[#aaa] rounded-lg text-[#5a5a5a] hover:border-[#2a2a2a] hover:text-[#2a2a2a] transition-colors"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  ← Back
                </button>
                <button
                  onClick={() => setStep(4)}
                  className="px-6 py-2 border border-dashed border-[#2a2a2a] rounded-lg text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
        
        {/* Step 4: Search Visibility */}
        {(isEditMode || step === 4) && (
          <div className="space-y-4 mb-8">
            <Card>
              <h2 className="text-lg text-[#2a2a2a] mb-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                Where should you appear?
              </h2>
              <p className="text-sm text-[#5a5a5a] mb-6" style={{ fontFamily: 'Courier Prime, monospace' }}>
                Choose where your profile shows up in search results. You can change this anytime on your profile page.
              </p>
              
              <div className="space-y-3">
                <label className={`flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition-colors ${
                  formData.searchVisibility === 'friends' 
                    ? 'border-[#2a2a2a] bg-[#2a2a2a]/5' 
                    : 'border-dashed border-[#aaa] hover:border-[#2a2a2a]'
                }`}>
                  <input
                    type="radio"
                    name="searchVisibility"
                    value="friends"
                    checked={formData.searchVisibility === 'friends'}
                    onChange={(e) => setFormData({...formData, searchVisibility: e.target.value})}
                    className="sr-only"
                  />
                  <span className="text-2xl">🤝</span>
                  <div>
                    <div className="font-medium text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      Friend searches only
                    </div>
                    <div className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      Only appear when people search for friends
                    </div>
                  </div>
                </label>
                
                <label className={`flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition-colors ${
                  formData.searchVisibility === 'dates' 
                    ? 'border-[#2a2a2a] bg-[#2a2a2a]/5' 
                    : 'border-dashed border-[#aaa] hover:border-[#2a2a2a]'
                }`}>
                  <input
                    type="radio"
                    name="searchVisibility"
                    value="dates"
                    checked={formData.searchVisibility === 'dates'}
                    onChange={(e) => setFormData({...formData, searchVisibility: e.target.value})}
                    className="sr-only"
                  />
                  <span className="text-2xl">💕</span>
                  <div>
                    <div className="font-medium text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      Dating searches only
                    </div>
                    <div className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      Only appear when people search for dates
                    </div>
                  </div>
                </label>
                
                <label className={`flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition-colors ${
                  formData.searchVisibility === 'both' 
                    ? 'border-[#2a2a2a] bg-[#2a2a2a]/5' 
                    : 'border-dashed border-[#aaa] hover:border-[#2a2a2a]'
                }`}>
                  <input
                    type="radio"
                    name="searchVisibility"
                    value="both"
                    checked={formData.searchVisibility === 'both'}
                    onChange={(e) => setFormData({...formData, searchVisibility: e.target.value})}
                    className="sr-only"
                  />
                  <span className="text-2xl">🌍</span>
                  <div>
                    <div className="font-medium text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      Both
                    </div>
                    <div className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      Appear in friend and dating searches
                    </div>
                  </div>
                </label>
              </div>
              
              <div className="mt-8 pt-6 border-t border-dashed border-[#aaa]">
                <h2 className="text-lg text-[#2a2a2a] mb-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  What are you looking for?
                </h2>
                <p className="text-sm text-[#5a5a5a] mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Select all that apply
                </p>
                
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: 'friends', label: '🤝 Friends', desc: 'Casual connections' },
                    { value: 'dates', label: '💕 Dates', desc: 'Romantic connections' },
                    { value: 'co-living', label: '🏠 Co-living', desc: 'Shared housing/community' },
                    { value: 'co-working', label: '💻 Co-working', desc: 'Work alongside others' },
                    { value: 'collaborators', label: '🤲 Collaborators', desc: 'Project partners' }
                  ].map((option) => (
                    <label
                      key={option.value}
                      className={`flex items-center gap-2 px-4 py-2 border rounded-lg cursor-pointer transition-colors ${
                        formData.lookingFor.includes(option.value)
                          ? 'border-[#2a2a2a] bg-[#2a2a2a]/5'
                          : 'border-dashed border-[#aaa] hover:border-[#2a2a2a]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        value={option.value}
                        checked={formData.lookingFor.includes(option.value)}
                        onChange={(e) => {
                          const updated = e.target.checked
                            ? [...formData.lookingFor, option.value]
                            : formData.lookingFor.filter(v => v !== option.value)
                          setFormData({...formData, lookingFor: updated.length ? updated : ['friends']})
                        }}
                        className="sr-only"
                      />
                      <span>{option.label.split(' ')[0]}</span>
                      <span className="text-sm" style={{ fontFamily: 'Courier Prime, monospace' }}>
                        {option.label.split(' ').slice(1).join(' ')}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </Card>
            
            {!isEditMode && (
              <div className="flex justify-between">
                <button
                  onClick={() => setStep(3)}
                  className="px-6 py-2 border border-dashed border-[#aaa] rounded-lg text-[#5a5a5a] hover:border-[#2a2a2a] hover:text-[#2a2a2a] transition-colors"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  ← Back
                </button>
                <button
                  onClick={() => setStep(5)}
                  className="px-6 py-2 border border-dashed border-[#2a2a2a] rounded-lg text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
        
        {/* Step 5: Photos */}
        {(isEditMode || step === 5) && (
          <div className="space-y-4 mb-8">
            <Card>
              <h2 className="text-lg text-[#2a2a2a] mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
                Add photos
              </h2>
              
              <div className="grid grid-cols-3 gap-3">
                {photos.map((photo) => (
                  <div key={photo.id} className="relative aspect-square">
                    <img
                      src={photo.url}
                      alt={photo.name}
                      className="w-full h-full object-cover rounded border border-dashed border-[#2a2a2a]"
                    />
                    <button
                      onClick={() => removePhoto(photo.id)}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-[#8a3a3a] text-white rounded-full text-xs hover:bg-[#6a2a2a]"
                    >
                      ×
                    </button>
                  </div>
                ))}
                
                {photos.length < 6 && (
                  <button
                    onClick={handlePhotoClick}
                    className="aspect-square border-2 border-dashed border-[#2a2a2a] rounded flex items-center justify-center hover:bg-[#2a2a2a]/5 transition-colors"
                  >
                    <span className="text-2xl text-[#2a2a2a]">+</span>
                  </button>
                )}
              </div>
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoChange}
                className="hidden"
              />
              
              <p className="text-xs text-[#5a5a5a] mt-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
                {photos.length}/6 photos
              </p>
            </Card>
            
            <div className="flex justify-between">
              {!isEditMode && (
                <button
                  onClick={() => setStep(3)}
                  className="px-6 py-2 border border-dashed border-[#aaa] rounded-lg text-[#5a5a5a] hover:border-[#2a2a2a] hover:text-[#2a2a2a] transition-colors"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  ← Back
                </button>
              )}
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || !formData.name}
                className={`px-8 py-3 border border-dashed border-[#2a2a2a] rounded-lg text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors disabled:opacity-50 ${isEditMode ? 'ml-auto' : ''}`}
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                {isSubmitting ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create Profile')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default OnboardingV2
