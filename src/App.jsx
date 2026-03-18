import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom'
import Onboarding from './pages/Onboarding'
import Profile from './pages/Profile'
import AgentBazaar from './pages/AgentBazaar'
import LandingPageDark from './pages/LandingPageDark'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import { api } from './services/api'
import './index.css'

// Hand-drawn SVG Search Border Component
const HandDrawnBorder = () => {
  return (
    <svg 
      className="hand-drawn-border" 
      viewBox="0 0 500 56"
      preserveAspectRatio="none"
    >
      <defs>
        <filter id="line-boil" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" seed="1" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="line-boil-intense" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="4" result="noise" seed="2" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <rect x="2" y="2" width="496" height="52" fill="none" stroke="#2a2a2a" strokeWidth="1.2" className="irregular-dash" rx="2" ry="2" style={{ strokeDasharray: '10,5,8,6,12,4,9,7,11,5' }} />
    </svg>
  )
}

// Hand-drawn border for advanced search - expands dynamically
const HandDrawnBorderAdvanced = ({ rowCount }) => {
  // Match actual rendered heights:
  // - Each row: 60px min-height + 20px margin = 80px
  // - Buttons section: ~70px
  // - Container padding: 48px (24px top + 24px bottom)
  // 1 row: 80 + 70 + 48 = 198px, round to 220
  // Each extra row adds 80px
  const height = 220 + (rowCount - 1) * 80
  
  return (
    <svg 
      className="hand-drawn-border-advanced" 
      viewBox={`0 0 500 ${height}`} 
      preserveAspectRatio="none"
      style={{ height: `${height}px` }}
    >
      <defs>
        <filter id="line-boil-advanced" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" seed="3" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <rect x="2" y="2" width="496" height={height - 4} fill="none" stroke="#2a2a2a" strokeWidth="1.2" className="irregular-dash" rx="4" ry="4" style={{ strokeDasharray: '10,5,8,6,12,4,9,7,11,5' }} />
    </svg>
  )
}

const SearchIcon = () => (
  <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="11" cy="11" r="8"/>
    <path d="m21 21-4.35-4.35"/>
  </svg>
)

const ChevronIcon = ({ isOpen }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s ease' }}>
    <path d="m6 9 6 6 6-6"/>
  </svg>
)

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M18 6 6 18M6 6l12 12"/>
  </svg>
)

const Illustration = () => (
  <img src="/people_cropped.png" alt="Four people celebrating" className="h-auto md:w-[125%] w-[110%] illustration-img" style={{ maxWidth: 'none', marginTop: '-15px', filter: 'contrast(1.05) brightness(0.98)' }} />
)

const Navigation = ({ onSignIn, onSignUp }) => {
  const navigate = useNavigate()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  
  // Check auth status on mount and when localStorage changes
  useEffect(() => {
    const checkAuth = () => {
      const profileId = localStorage.getItem('plm_profile_id')
      setIsAuthenticated(!!profileId)
    }
    
    checkAuth()
    
    // Listen for storage changes (e.g., when auth state changes in another tab)
    window.addEventListener('storage', checkAuth)
    
    return () => window.removeEventListener('storage', checkAuth)
  }, [])
  
  const handleSignOut = () => {
    localStorage.removeItem('plm_profile_id')
    localStorage.removeItem('plm_token')
    setIsAuthenticated(false)
    navigate('/')
  }
  
  return (
    <nav className="fixed top-0 left-0 right-0 flex justify-end items-center px-6 py-4 z-50 bg-[#F1EEE3]/80 backdrop-blur-sm">
      {isAuthenticated ? (
        <>
          <button onClick={() => navigate('/profile')} className="nav-link">Profile</button>
          <button onClick={() => navigate('/agents')} className="nav-link">Agents</button>
          <button onClick={handleSignOut} className="nav-link">Sign Out</button>
        </>
      ) : (
        <>
          <button onClick={onSignIn} className="nav-link">Sign In</button>
          <button onClick={onSignUp} className="nav-link">Sign Up</button>
          <button onClick={() => navigate('/profile')} className="nav-link">Profile</button>
          <button onClick={() => navigate('/agents')} className="nav-link">Agents</button>
        </>
      )}
    </nav>
  )
}

const AuthModal = ({ isOpen, onClose, type, onSuccess }) => {
  if (!isOpen) return null
  const isSignIn = type === 'signin'
  const handleAuth = () => { 
    onClose()
    onSuccess?.()
  }
  
  return (
    <div className="modal-overlay active" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}><CloseIcon /></button>
        <h2 className="modal-title">{isSignIn ? 'Sign In' : 'Sign Up'}</h2>
        {isSignIn ? (
          <>
            <button className="auth-option ethereum" onClick={() => handleAuth()}>Sign In With Ethereum</button>
            <div className="auth-divider">or</div>
            <div className="form-group"><label>Email</label><input type="email" placeholder="you@example.com" /></div>
            <div className="form-group"><label>Password</label><input type="password" placeholder="••••••••" /></div>
            <button className="auth-option" onClick={() => handleAuth()}>Sign In With Email</button>
            <button className="auth-option" onClick={() => handleAuth()}>Sign In With Google</button>
            <button className="auth-option" onClick={() => handleAuth()}>Sign In With Apple</button>
          </>
        ) : (
          <>
            <button className="auth-option ethereum" onClick={() => handleAuth()}>Use Ethereum Wallet</button>
            <button className="auth-option" onClick={() => handleAuth()}>Use Email</button>
            <button className="auth-option" onClick={() => handleAuth()}>Use Google</button>
            <button className="auth-option" onClick={() => handleAuth()}>Use Apple</button>
          </>
        )}
      </div>
    </div>
  )
}

const ImportanceMeter = ({ onChange }) => {
  const [level, setLevel] = useState(0)
  const handleClick = (newLevel) => { setLevel(newLevel); onChange?.(newLevel) }
  return (
    <div className="importance-meter">
      {[1, 2, 3, 4, 5].map((l) => (
        <div key={l} className={`importance-segment ${l <= level ? 'active' : ''} ${l === 5 ? 'crucial' : ''}`} onClick={() => handleClick(l)}>
          {l === 5 && l <= level && <span className="crucial-label">Crucial</span>}
        </div>
      ))}
    </div>
  )
}

const ImportanceTooltip = () => {
  const [showTooltip, setShowTooltip] = useState(false)
  return (
    <div className="importance-tooltip-container">
      <span className="importance-question-mark" onMouseEnter={() => setShowTooltip(true)} onMouseLeave={() => setShowTooltip(false)}>?</span>
      {showTooltip && <div className="importance-tooltip">Click to rank how important this trait is to you</div>}
    </div>
  )
}

const SearchRow = ({ onAdd, onRemove, canAdd, canRemove }) => {
  return (
    <div className="search-row-advanced">
      <div className="search-input-container-advanced">
        <input type="text" className="search-input-field-advanced" placeholder="Enter interest or keyword..." />
        <div className="importance-row"><ImportanceMeter /><ImportanceTooltip /></div>
      </div>
      {canAdd && <button className="add-button-advanced" onClick={onAdd}>+</button>}
      {canRemove && <button className="remove-button-advanced" onClick={onRemove}>−</button>}
    </div>
  )
}

// Search Intent Toggle Component
const SearchIntentToggle = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false)
  
  const options = [
    { key: 'friends', label: 'F', full: 'Friends' },
    { key: 'dates', label: 'D', full: 'Dates' }
  ]
  
  const current = options.find(o => o.key === value) || options[0]
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-full border-2 border-dashed border-[#2a2a2a] flex items-center justify-center text-[#2a2a2a] font-bold text-lg hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
        style={{ fontFamily: 'Courier Prime, monospace' }}
        title={`Search for ${current.full}`}
      >
        {current.label}
      </button>
      
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 bg-[#F1EEE3] border border-dashed border-[#2a2a2a] rounded-lg shadow-lg z-20 overflow-hidden">
          {options.map((opt) => (
            <button
              key={opt.key}
              onClick={() => { onChange(opt.key); setIsOpen(false) }}
              className={`block w-full px-4 py-2 text-left text-sm whitespace-nowrap transition-colors ${
                value === opt.key 
                  ? 'bg-[#2a2a2a] text-[#F1EEE3]' 
                  : 'hover:bg-[#2a2a2a] hover:text-[#F1EEE3]'
              }`}
              style={{ fontFamily: 'Courier Prime, monospace' }}
            >
              <span className="font-bold mr-2">{opt.label}</span>
              {opt.full}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Location Selector Component
const LocationSelector = () => {
  const [location, setLocation] = useState('Planet Earth')
  const [isEditing, setIsEditing] = useState(false)
  const [tempLocation, setTempLocation] = useState('')
  
  const handleEdit = () => {
    setTempLocation(location)
    setIsEditing(true)
  }
  
  const handleSave = () => {
    setLocation(tempLocation || 'Planet Earth')
    setIsEditing(false)
  }
  
  const handleCancel = () => {
    setIsEditing(false)
  }
  
  if (isEditing) {
    return (
      <div className="flex items-center justify-center gap-2 text-sm">
        <span style={{ fontFamily: 'Courier Prime, monospace' }}>Location:</span>
        <input
          type="text"
          value={tempLocation}
          onChange={(e) => setTempLocation(e.target.value)}
          placeholder="Enter city, country..."
          className="bg-transparent border-b border-dashed border-[#2a2a2a] outline-none text-[#2a2a2a] px-1"
          style={{ fontFamily: 'Courier Prime, monospace', minWidth: '150px' }}
          autoFocus
        />
        <button 
          onClick={handleSave}
          className="text-[#2a2a2a] hover:text-[#5a5a5a] px-1"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          ✓
        </button>
        <button 
          onClick={handleCancel}
          className="text-[#aaa] hover:text-[#8a3a3a] px-1"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          ×
        </button>
      </div>
    )
  }
  
  return (
    <button 
      onClick={handleEdit}
      className="flex items-center justify-center gap-1 text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors border-b border-dashed border-transparent hover:border-[#2a2a2a] pb-1"
      style={{ fontFamily: 'Courier Prime, monospace' }}
    >
      <span>📍</span>
      <span>Search location: {location}</span>
    </button>
  )
}

// Landing Page Component
function LandingPage() {
  const navigate = useNavigate()
  const [modalOpen, setModalOpen] = useState(false)
  const [modalType, setModalType] = useState('signin')
  const [advancedSearchOpen, setAdvancedSearchOpen] = useState(false)
  const [searchRows, setSearchRows] = useState([{ id: 1 }])
  const [selectedCategories, setSelectedCategories] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState(null)
  const [searchIntent, setSearchIntent] = useState('friends')
  
  const openModal = (type) => { setModalType(type); setModalOpen(true) }
  const closeModal = () => setModalOpen(false)
  const toggleAdvancedSearch = () => setAdvancedSearchOpen(!advancedSearchOpen)
  const addSearchRow = () => { if (searchRows.length < 15) setSearchRows([...searchRows, { id: Date.now() }]) }
  const removeSearchRow = (index) => {
    const newRows = searchRows.filter((_, i) => i !== index)
    setSearchRows(newRows.length ? newRows : [{ id: Date.now() }])
  }
  const toggleCategory = (category) => {
    setSelectedCategories(prev => prev.includes(category) ? prev.filter(c => c !== category) : [...prev, category])
  }
  
  const handleSearch = async (e) => {
    if (e) e.preventDefault()
    if (!searchQuery.trim()) return
    
    setIsSearching(true)
    setSearchError(null)
    
    try {
      const results = await api.searchProfiles(searchQuery, {
        limit: 10,
        intent: searchIntent
      })
      setSearchResults(results)
    } catch (err) {
      setSearchError(err.message)
    } finally {
      setIsSearching(false)
    }
  }
  
  return (
    <div className="min-h-screen flex flex-col items-center bg-[#F1EEE3] px-4 sm:px-6 md:px-12 lg:px-24 pt-20 pb-10">
      <Navigation onSignIn={() => openModal('signin')} onSignUp={() => openModal('signup')} />
      <AuthModal 
        isOpen={modalOpen} 
        onClose={closeModal} 
        type={modalType}
        onSuccess={() => navigate('/onboarding')}
      />
      
      <h1 className="text-2xl md:text-3xl tracking-[0.15em] mb-2 text-[#2a2a2a] font-normal">people like me</h1>
      <p className="text-xs md:text-sm tracking-[0.08em] mb-8 text-[#5a5a5a] font-normal text-center" style={{ fontFamily: 'Courier Prime, monospace' }}>
        (a search engine for people who want to be found)
      </p>
      
      <div className="w-full max-w-[480px] flex items-center gap-3">
        <form onSubmit={handleSearch} className="search-wrapper flex-1" style={{ height: '56px' }}>
          <HandDrawnBorder />
          <SearchIcon />
          <input 
            type="text" 
            className="search-input" 
            placeholder="Search for people..." 
            aria-label="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
        <SearchIntentToggle value={searchIntent} onChange={setSearchIntent} />
      </div>
      
      {/* Search Results */}
      {(isSearching || searchError || searchResults) && (
        <div className="w-full max-w-[480px] mt-4 mb-4">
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
          {searchResults && searchResults.results && Array.isArray(searchResults.results) && (
            <div className="bg-white/50 rounded-lg p-4 border border-dashed border-[#2a2a2a]">
              <p className="text-sm text-[#5a5a5a] mb-3" style={{ fontFamily: 'Courier Prime, monospace' }}>
                Found {searchResults.total_found || 0} people ({(searchResults.search_time_ms || 0).toFixed(0)}ms)
              </p>
              <div className="space-y-3">
                {searchResults.results.length === 0 ? (
                  <p className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    No matches found. Try a different search term.
                  </p>
                ) : (
                  searchResults.results.slice(0, 5).map((result, i) => (
                    <div 
                      key={i} 
                      className="p-3 border border-dashed border-[#aaa] rounded cursor-pointer hover:border-[#2a2a2a] transition-colors"
                      onClick={() => navigate(`/profile?id=${result.profile?.id}`)}
                    >
                      <div className="flex justify-between items-start">
                        <h3 className="font-medium text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                          {result.profile?.display_name || 'Anonymous'}
                        </h3>
                        <span className="text-xs text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                          {((result.similarity_score || 0) * 100).toFixed(0)}% match
                        </span>
                      </div>
                      <p className="text-sm text-[#5a5a5a] mt-1 line-clamp-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                        {(result.profile?.bio || '').slice(0, 100)}...
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Location selector */}
      <div className="w-full max-w-[480px] mt-2 mb-2 flex justify-center">
        <LocationSelector />
      </div>
      
      <button className="advanced-search-link" onClick={toggleAdvancedSearch}>
        Advanced Search <ChevronIcon isOpen={advancedSearchOpen} />
      </button>
      
      <div className="illustration-container" style={{ maxWidth: '550px', width: '100%', overflow: 'visible', marginTop: '-10px' }}>
        <Illustration />
      </div>
      
      <div className={`advanced-search-section ${advancedSearchOpen ? 'active' : ''}`}>
        <div className="advanced-search-container">
          <HandDrawnBorderAdvanced rowCount={searchRows.length} />
          <div className="advanced-search-content">
            {searchRows.map((row, index) => (
              <SearchRow key={row.id} onAdd={addSearchRow} onRemove={() => removeSearchRow(index)} canAdd={index === searchRows.length - 1 && searchRows.length < 15} canRemove={searchRows.length > 1} />
            ))}
            <div className="category-buttons-container">
              {['friends', 'dates', 'groups'].map((category) => (
                <button key={category} className={`category-btn ${selectedCategories.includes(category) ? 'active' : ''}`} onClick={() => toggleCategory(category)}>{category}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex-grow min-h-[50vh]"></div>
      
      <footer className="pt-16 pb-12 text-center">
        <p className="text-base tracking-[0.12em] text-[#2a2a2a] mb-2" style={{ fontFamily: 'Courier Prime, monospace' }}>It's stupid we had to build this site.</p>
        <p className="text-sm text-[#6a6a6a]" style={{ fontFamily: 'Courier Prime, monospace' }}>Literally not an engagement farm. A public good.</p>
      </footer>
    </div>
  )
}

// Main App with Router
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPageDark />} />
        <Route path="/landing-original" element={<LandingPage />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/agents" element={<AgentBazaar />} />
      </Routes>
    </Router>
  )
}

export default App