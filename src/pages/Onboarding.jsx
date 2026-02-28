import React, { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { api, authStore } from '../services/api'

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

function Onboarding() {
  const navigate = useNavigate()
  const location = useLocation()
  const fileInputRef = useRef(null)
  
  const queryParams = new URLSearchParams(location.search)
  const editProfileId = queryParams.get('edit')
  const isEditMode = !!editProfileId
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(isEditMode)
  const [error, setError] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    datingBio: '',
    showDatingBio: false,
    location: '',
    interests: [],
    newInterest: '',
    secretInterests: [],
    newSecretInterest: '',
    showSecretInterests: false,
    lookingFor: ['friends']
  })
  const [photos, setPhotos] = useState([])
  
  useEffect(() => {
    if (isEditMode) {
      const loadProfile = async () => {
        try {
          const profile = await api.getProfile(editProfileId)
          
          const interestsArray = Object.entries(profile.interests || {}).map(([label, data]) => {
            if (typeof data === 'object') {
              return { label, rating: data.rating || 3, visibility: data.visibility || 'public' }
            }
            return { label, rating: data, visibility: 'public' }
          })
          
          const secretInterestsArray = (profile.secret_interests || []).map(s => 
            typeof s === 'string' ? { label: s, rating: 3 } : { label: s.label || s, rating: s.rating || 3 }
          )
          
          setFormData({
            name: profile.display_name || '',
            bio: profile.bio || '',
            datingBio: profile.dating_bio || '',
            showDatingBio: !!profile.dating_bio,
            location: profile.location_name || '',
            interests: interestsArray,
            newInterest: '',
            secretInterests: secretInterestsArray,
            newSecretInterest: '',
            showSecretInterests: secretInterestsArray.length > 0,
            lookingFor: profile.looking_for || [profile.search_intent] || ['friends']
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
  
  const updateInterestVisibility = (index, visibility) => {
    const updated = [...formData.interests]
    updated[index].visibility = visibility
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
  
  const updateSecretInterestRating = (index, rating) => {
    const updated = [...formData.secretInterests]
    updated[index].rating = rating
    setFormData({ ...formData, secretInterests: updated })
  }
  
  const removeSecretInterest = (index) => {
    setFormData({
      ...formData,
      secretInterests: formData.secretInterests.filter((_, i) => i !== index)
    })
  }
  
  const handleKeyPress = (e, isSecret = false) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (isSecret) {
        addSecretInterest()
      } else {
        addInterest()
      }
    }
  }
  
  const toggleLookingFor = (type) => {
    setFormData(prev => {
      const current = prev.lookingFor
      const updated = current.includes(type)
        ? current.filter(t => t !== type)
        : [...current, type]
      return { ...prev, lookingFor: updated.length > 0 ? updated : ['friends'] }
    })
  }
  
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
  
  const handleSubmit = async () => {
    setIsSubmitting(true)
    setError(null)
    
    try {
      // Split interests by visibility
      const publicInterests = {}
      const datingInterests = {}
      
      formData.interests.forEach(i => {
        if (i.visibility === 'dating') {
          datingInterests[i.label] = i.rating
        } else {
          publicInterests[i.label] = i.rating
        }
      })
      
      // Merge public and dating interests for storage
      const allInterests = { ...publicInterests, ...datingInterests }
      
      const profileData = {
        display_name: formData.name,
        bio: formData.bio,
        dating_bio: formData.showDatingBio ? formData.datingBio : null,
        location_name: formData.location,
        interests: allInterests,
        secret_interests: formData.secretInterests.map(i => ({
          label: i.label,
          rating: i.rating
        })),
        search_intent: formData.lookingFor[0] || 'friends',
        looking_for: formData.lookingFor,
        photos: photos.map(p => p.url).filter(url => url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:'))
      }
      
      if (isEditMode) {
        await api.updateProfile(editProfileId, profileData)
        navigate('/profile')
      } else {
        const profile = await api.createProfile(profileData)
        authStore.setProfileId(profile.id)
        navigate('/profile')
      }
    } catch (err) {
      const errorMessage = err.message || String(err) || 'Unknown error'
      setError(errorMessage)
      setIsSubmitting(false)
    }
  }
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F1EEE3] flex items-center justify-center">
        <p style={{ fontFamily: 'Courier Prime, monospace' }}>Loading profile...</p>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-[#F1EEE3]">
      <header className="relative pt-12 pb-8 px-6">
        <button 
          onClick={() => navigate('/')}
          className="absolute left-6 top-12 text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          ← Home
        </button>
        <h1 className="text-2xl tracking-[0.15em] text-[#2a2a2a] text-center" style={{ fontFamily: 'Courier Prime, monospace' }}>
          people like me
        </h1>
      </header>
      
      <main className="max-w-xl mx-auto px-6 pb-24">
        
        {/* Name */}
        <section className="mb-16">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>1</span>
            <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              What should we call you?
            </label>
          </div>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            placeholder="Your name"
            className="w-full bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 text-lg outline-none focus:border-solid"
            style={{ fontFamily: 'Courier Prime, monospace' }}
          />
        </section>
        
        {/* Bio */}
        <section className="mb-16">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>2</span>
            <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              Tell people who you are
            </label>
          </div>
          <textarea
            value={formData.bio}
            onChange={(e) => setFormData({...formData, bio: e.target.value})}
            placeholder="I'm a solidity dev who climbs rocks and plays banjo..."
            rows={4}
            className="w-full bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 outline-none focus:border-solid resize-none"
            style={{ fontFamily: 'Courier Prime, monospace' }}
          />
        </section>
        
        {/* Dating Bio */}
        <section className="mb-16">
          {!formData.showDatingBio ? (
            <button
              onClick={() => setFormData({...formData, showDatingBio: true})}
              className="flex items-center gap-2 text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors border border-dashed border-[#aaa] rounded-full px-4 py-2"
              style={{ fontFamily: 'Courier Prime, monospace' }}
            >
              <span>+</span>
              <span>Add a dating bio</span>
              <Tooltip text="Only visible to those searching for dates" />
            </button>
          ) : (
            <>
              <div className="flex justify-between items-baseline mb-3">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>3</span>
                  <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    Dating bio
                    <Tooltip text="Only visible to those searching for dates" />
                  </label>
                </div>
                <button
                  onClick={() => setFormData({...formData, showDatingBio: false, datingBio: ''})}
                  className="text-xs text-[#aaa] hover:text-[#8a3a3a]"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  Remove
                </button>
              </div>
              <textarea
                value={formData.datingBio}
                onChange={(e) => setFormData({...formData, datingBio: e.target.value})}
                placeholder="What are you looking for in a partner? What makes you a great date?"
                rows={3}
                className="w-full bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 outline-none focus:border-solid resize-none"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              />
            </>
          )}
        </section>
        
        {/* Location */}
        <section className="mb-16">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>4</span>
            <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              Where are you?
            </label>
          </div>
          <input
            type="text"
            value={formData.location}
            onChange={(e) => setFormData({...formData, location: e.target.value})}
            placeholder="Denver, CO or Planet Earth"
            className="w-full bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 outline-none focus:border-solid"
            style={{ fontFamily: 'Courier Prime, monospace' }}
          />
        </section>
        
        {/* Interests with visibility toggle */}
        <section className="mb-8">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>5</span>
            <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              Interests/skills/keywords
            </label>
          </div>
          
          <div className="flex gap-2 mb-6">
            <input
              type="text"
              value={formData.newInterest}
              onChange={(e) => setFormData({...formData, newInterest: e.target.value})}
              onKeyPress={(e) => handleKeyPress(e, false)}
              placeholder="solidity, climbing, bluegrass..."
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
            <div className="space-y-6">
              {formData.interests.map((interest, index) => (
                <div key={index} className="group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      {interest.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {/* Visibility toggle */}
                      <select
                        value={interest.visibility || 'public'}
                        onChange={(e) => updateInterestVisibility(index, e.target.value)}
                        className="text-xs bg-transparent border border-dashed border-[#aaa] rounded px-2 py-1"
                        style={{ fontFamily: 'Courier Prime, monospace' }}
                      >
                        <option value="public">Public</option>
                        <option value="dating">Dating only</option>
                      </select>
                      <button
                        onClick={() => removeInterest(index)}
                        className="text-[#aaa] hover:text-[#8a3a3a] text-sm"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>mildly interested</span>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={interest.rating}
                      onChange={(e) => updateInterestRating(index, parseInt(e.target.value))}
                      className="flex-1 h-1 bg-[#ddd] appearance-none cursor-pointer"
                      style={{ 
                        background: `linear-gradient(to right, #2a2a2a ${(interest.rating - 1) * 25}%, #ddd ${(interest.rating - 1) * 25}%)`
                      }}
                    />
                    <span className="text-xs text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>integral</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        
        {/* Secret interests */}
        <section className="mb-8">
          {!formData.showSecretInterests ? (
            <button
              onClick={() => setFormData({...formData, showSecretInterests: true})}
              className="flex items-center gap-2 text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors border border-dashed border-[#aaa] rounded-full px-4 py-2"
              style={{ fontFamily: 'Courier Prime, monospace' }}
            >
              <span>+</span>
              <span>Secret interests</span>
              <Tooltip text="Searchable but never shown on your profile." />
            </button>
          ) : (
            <div className="border border-dashed border-[#8a3a3a] rounded-lg p-6 bg-[#fff5f5]/30">
              <div className="flex justify-between items-baseline mb-6">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full border border-dashed border-[#8a3a3a] flex items-center justify-center text-xs text-[#8a3a3a]" style={{ fontFamily: 'Courier Prime, monospace' }}>5a</span>
                  <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    Secret interests
                    <Tooltip text="Searchable but never shown on your profile." />
                  </label>
                </div>
                <button
                  onClick={() => setFormData({...formData, showSecretInterests: false, secretInterests: []})}
                  className="text-xs text-[#aaa] hover:text-[#8a3a3a]"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  Remove section
                </button>
              </div>
              
              <div className="flex gap-2 mb-6">
                <input
                  type="text"
                  value={formData.newSecretInterest}
                  onChange={(e) => setFormData({...formData, newSecretInterest: e.target.value})}
                  onKeyPress={(e) => handleKeyPress(e, true)}
                  placeholder="things you want to be found for..."
                  className="flex-1 bg-transparent border-b border-dashed border-[#8a3a3a] pb-2 outline-none focus:border-solid placeholder:text-[#aaa]"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                />
                <button
                  onClick={addSecretInterest}
                  className="px-3 py-1 border border-dashed border-[#8a3a3a] rounded text-sm text-[#8a3a3a] hover:bg-[#8a3a3a] hover:text-white transition-colors"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  +
                </button>
              </div>
              
              {formData.secretInterests.length > 0 && (
                <div className="space-y-6">
                  {formData.secretInterests.map((interest, index) => (
                    <div key={index} className="group">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                          {interest.label}
                        </span>
                        <button
                          onClick={() => removeSecretInterest(index)}
                          className="text-[#aaa] hover:text-[#8a3a3a] text-sm"
                        >
                          ×
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>mildly interested</span>
                        <input
                          type="range"
                          min="1"
                          max="5"
                          value={interest.rating}
                          onChange={(e) => updateSecretInterestRating(index, parseInt(e.target.value))}
                          className="flex-1 h-1 bg-[#ddd] appearance-none cursor-pointer"
                          style={{ 
                            background: `linear-gradient(to right, #8a3a3a ${(interest.rating - 1) * 25}%, #ddd ${(interest.rating - 1) * 25}%)`
                          }}
                        />
                        <span className="text-xs text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>integral</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
        
        {/* Photos */}
        <section className="mb-16">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>6</span>
            <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              Add photos ({photos.length}/6)
            </label>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotoChange}
            className="hidden"
          />
          
          <div className="flex gap-4 flex-wrap">
            {photos.map(photo => (
              <div key={photo.id} className="relative w-24 h-24">
                <img 
                  src={photo.url} 
                  alt={photo.name}
                  className="w-full h-full object-cover rounded border border-dashed border-[#2a2a2a]"
                />
                <button
                  onClick={() => removePhoto(photo.id)}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-[#8a3a3a] text-white rounded-full text-xs flex items-center justify-center hover:bg-[#6a2a2a]"
                >
                  ×
                </button>
              </div>
            ))}
            {photos.length < 6 && (
              <button 
                onClick={handlePhotoClick}
                className="w-24 h-24 border border-dashed border-[#2a2a2a] rounded flex flex-col items-center justify-center text-[#aaa] hover:text-[#2a2a2a] hover:border-solid transition-colors"
              >
                <span className="text-2xl">+</span>
              </button>
            )}
          </div>
        </section>
        
        {/* Looking for */}
        <section className="mb-16">
          <div className="flex items-center gap-3 mb-4">
            <span className="w-6 h-6 rounded-full border border-dashed border-[#2a2a2a] flex items-center justify-center text-xs text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>7</span>
            <label className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              What are you looking for? (select all that apply)
            </label>
          </div>
          <div className="flex gap-3 flex-wrap">
            {['friends', 'dates', 'collaborators', 'group members'].map((type) => (
              <button
                key={type}
                onClick={() => toggleLookingFor(type)}
                className={`px-4 py-2 border border-dashed border-[#2a2a2a] rounded-full text-sm capitalize transition-colors ${
                  formData.lookingFor.includes(type)
                    ? 'bg-[#2a2a2a] text-[#F1EEE3]'
                    : 'hover:bg-[#2a2a2a] hover:text-[#F1EEE3]'
                }`}
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                {type}
              </button>
            ))}
          </div>
        </section>
        
        {/* Error */}
        {error && (
          <div className="mb-6 p-4 border border-dashed border-[#8a3a3a] rounded bg-[#fff5f5] text-[#8a3a3a] text-sm" style={{ fontFamily: 'Courier Prime, monospace' }}>
            Error: {error}
          </div>
        )}
        
        {/* Submit */}
        <div className="pt-8 border-t border-dashed border-[#2a2a2a]">
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !formData.name || !formData.bio}
            className="w-full py-3 border border-dashed border-[#2a2a2a] rounded text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ fontFamily: 'Courier Prime, monospace' }}
          >
            {isSubmitting ? 'Saving...' : (isEditMode ? 'Save changes' : 'Create profile')}
          </button>
          <p className="text-center text-xs text-[#aaa] mt-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
            You can edit this anytime
          </p>
        </div>
        
      </main>
    </div>
  )
}

export default Onboarding