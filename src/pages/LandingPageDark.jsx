import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'

// Dark theme landing page - completely self-contained styles
const darkStyles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(180deg, #1a1a18 0%, #2a2a26 100%)',
    color: '#e8e4dc',
    fontFamily: "Inter, sans-serif",
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '6rem 1.5rem 2.5rem',
  },
  header: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.5rem',
    background: '#f5f1e8',
    zIndex: 50,
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  navLink: {
    fontFamily: "Courier Prime, monospace",
    fontSize: '0.85rem',
    color: '#5a5650',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0.5rem 1rem',
    transition: 'opacity 0.2s',
  },
  headerBtn: {
    padding: '0.6rem 1.5rem',
    fontSize: '0.7rem',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    border: '1px solid #c0bcb4',
    background: 'transparent',
    color: '#5a5650',
    cursor: 'pointer',
    fontFamily: "Courier Prime, monospace",
    marginLeft: '0.5rem',
  },
  headerBtnPrimary: {
    background: '#2a2a26',
    color: '#f5f1e8',
    borderColor: '#2a2a26',
  },
  tagline: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '0.25rem',
    marginTop: '1rem',
  },
  taglineLine: {
    width: '40px',
    height: '1px',
    background: '#8a8680',
  },
  taglineText: {
    fontSize: '0.7rem',
    letterSpacing: '0.25em',
    textTransform: 'uppercase',
    color: '#a8a49c',
    fontFamily: "Inter, sans-serif",
  },
  title: {
    fontFamily: "Cormorant Garamond, serif",
    fontSize: 'clamp(2rem, 7vw, 3.5rem)',
    fontStyle: 'italic',
    fontWeight: 400,
    color: '#c8c4bc',
    lineHeight: 1.1,
    marginBottom: '1rem',
    marginTop: '0',
    textShadow: '0 2px 20px rgba(0,0,0,0.3)',
    textAlign: 'left',
    width: '100%',
    maxWidth: '600px',
  },
  heroImageContainer: {
    position: 'relative',
    width: '100%',
    maxWidth: '900px',
    height: '200px',
    margin: '0.5rem 0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    opacity: 0.15,
  },
  heroImage: {
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: 'contain',
    filter: 'grayscale(100%) brightness(0.7)',
  },
  searchBar: {
    display: 'flex',
    alignItems: 'center',
    borderBottom: '1px solid #6a6660',
    paddingBottom: '0.75rem',
    marginBottom: '1rem',
    width: '100%',
    maxWidth: '600px',
  },
  searchInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    fontFamily: "Inter, sans-serif",
    fontSize: '1rem',
    color: '#a8a49c',
    outline: 'none',
    width: '100%',
  },
  searchBtn: {
    width: '48px',
    height: '48px',
    border: '1px solid #6a6660',
    background: 'transparent',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s',
  },
  searchMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
    width: '100%',
    maxWidth: '600px',
  },
  locationBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    color: '#a8a49c',
    cursor: 'pointer',
    background: 'transparent',
    border: 'none',
    fontFamily: "Inter, sans-serif",
  },
  locationDot: {
    width: '8px',
    height: '8px',
    background: '#d06050',
    borderRadius: '50%',
  },
  advancedToggle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    color: '#a8a49c',
    cursor: 'pointer',
    background: 'transparent',
    border: 'none',
    fontFamily: "Courier Prime, monospace",
  },
  distanceSelector: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    color: '#a8a49c',
    marginBottom: '2rem',
    fontFamily: "Courier Prime, monospace",
    width: '100%',
    maxWidth: '600px',
  },
  distanceSelect: {
    background: 'transparent',
    border: '1px solid #6a6660',
    color: '#a8a49c',
    padding: '0.3rem 0.5rem',
    fontFamily: "Courier Prime, monospace",
    fontSize: '0.8rem',
    cursor: 'pointer',
    outline: 'none',
  },
  filters: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
    marginBottom: '2rem',
    justifyContent: 'center',
    width: '100%',
    maxWidth: '600px',
  },
  filterPill: {
    padding: '0.6rem 1.2rem',
    border: '1px dashed #5a5650',
    background: 'transparent',
    color: '#a8a49c',
    fontSize: '0.75rem',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    cursor: 'pointer',
    fontFamily: "Courier Prime, monospace",
    transition: 'all 0.2s',
  },
  filterPillActive: {
    borderStyle: 'solid',
    borderColor: '#e8e4dc',
    color: '#e8e4dc',
    background: 'rgba(232,228,220,0.05)',
  },
  findPeopleContainer: {
    display: 'flex',
    justifyContent: 'center',
    margin: '2rem 0 3rem',
  },
  findPeopleBtn: {
    padding: '0.875rem 2rem',
    background: '#8b5cf6',
    color: '#f5f1e8',
    border: 'none',
    borderRadius: '6px',
    fontFamily: "Courier Prime, monospace",
    fontSize: '0.9rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  footer: {
    padding: '6rem 2rem',
    textAlign: 'center',
    marginTop: 'auto',
  },
  footerText: {
    fontFamily: "Courier Prime, monospace",
    fontSize: '1.25rem',
    color: '#c8c4bc',
    textAlign: 'center',
    letterSpacing: '0.12em',
    marginBottom: '0.75rem',
  },
  footerSubtext: {
    fontFamily: "Courier Prime, monospace",
    fontSize: '0.95rem',
    color: '#8a8680',
    textAlign: 'center',
    letterSpacing: '0.05em',
  },
  statsCard: {
    position: 'fixed',
    bottom: '2rem',
    right: '2rem',
    background: '#f5f1e8',
    padding: '1.25rem 1.5rem',
    minWidth: '160px',
    zIndex: 100,
  },
  statsNumber: {
    fontFamily: "Cormorant Garamond, serif",
    fontSize: '2.5rem',
    fontWeight: 600,
    color: '#2a2a26',
    lineHeight: 1,
  },
  statsLabel: {
    fontSize: '0.65rem',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    color: '#8a8680',
    marginTop: '0.25rem',
    lineHeight: 1.4,
    fontFamily: "Inter, sans-serif",
  },
  advancedPanel: {
    background: 'rgba(42, 42, 38, 0.5)',
    border: '1px solid #6a6660',
    borderRadius: '8px',
    padding: '1.5rem',
    width: '100%',
    maxWidth: '600px',
    marginTop: '1rem',
  },
  categoryContainer: {
    display: 'flex',
    flexDirection: 'row',
    gap: '0.75rem',
    justifyContent: 'center',
    marginTop: '1.5rem',
    marginBottom: '1rem',
    flexWrap: 'wrap',
  },
  categoryBtn: {
    padding: '0.4rem 1rem',
    border: '1px dashed #5a5650',
    borderRadius: '100px',
    background: 'transparent',
    color: '#a8a49c',
    fontSize: '0.8rem',
    fontFamily: "Courier Prime, monospace",
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  categoryBtnActive: {
    background: '#e8e4dc',
    color: '#2a2a26',
    borderColor: '#e8e4dc',
  },
  searchActionBtn: {
    padding: '0.6rem 1.5rem',
    border: '1px dashed #6a6660',
    background: 'transparent',
    color: '#a8a49c',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontFamily: "Courier Prime, monospace",
  },
}

// Icons
const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a8a49c" strokeWidth="2">
    <circle cx="11" cy="11" r="8"/>
    <path d="m21 21-4.35-4.35"/>
  </svg>
)

const ChevronIcon = ({ isOpen }) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#a8a49c" strokeWidth="2" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
    <polyline points="6 9 12 15 18 9"/>
  </svg>
)

export default function LandingPageDark() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [searchIntent, setSearchIntent] = useState('friends')
  const [advancedSearchOpen, setAdvancedSearchOpen] = useState(false)
  const [selectedCategories, setSelectedCategories] = useState(['friends'])
  const [searchRows, setSearchRows] = useState([{ id: 1, query: '', importance: 3 }])
  const [isAdvancedSearching, setIsAdvancedSearching] = useState(false)
  const [advancedSearchResults, setAdvancedSearchResults] = useState(null)
  const [advancedSearchError, setAdvancedSearchError] = useState(null)
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('plm_token')
    const storedProfile = localStorage.getItem('profile')
    if (token && storedProfile) {
      setProfile(JSON.parse(storedProfile))
    }
  }, [])

  const handleSearch = async () => {
    if (!searchQuery.trim()) return
    try {
      const results = await api.searchProfiles(searchQuery, { intent: searchIntent })
      navigate('/results', { state: { results, query: searchQuery } })
    } catch (err) {
      console.error('Search failed:', err)
    }
  }

  const toggleAdvancedSearch = () => {
    setAdvancedSearchOpen(!advancedSearchOpen)
  }

  const addSearchRow = () => {
    if (searchRows.length < 15) {
      setSearchRows([...searchRows, { id: Date.now(), query: '', importance: 3 }])
    }
  }

  const removeSearchRow = (index) => {
    if (searchRows.length > 1) {
      const newRows = [...searchRows]
      newRows.splice(index, 1)
      setSearchRows(newRows)
    }
  }

  const updateSearchRow = (index, field, value) => {
    const newRows = [...searchRows]
    newRows[index][field] = value
    setSearchRows(newRows)
  }

  const toggleCategory = (category) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter(c => c !== category))
    } else {
      setSelectedCategories([...selectedCategories, category])
    }
  }

  const handleAdvancedSearch = async () => {
    setIsAdvancedSearching(true)
    setAdvancedSearchError(null)
    try {
      const query = searchRows.map(row => row.query).filter(q => q.trim()).join(' ')
      if (!query) {
        setAdvancedSearchError('Please enter at least one search term')
        setIsAdvancedSearching(false)
        return
      }
      const results = await api.searchProfiles(query, { intent: searchIntent })
      setAdvancedSearchResults(results)
    } catch (err) {
      setAdvancedSearchError(err.message)
    } finally {
      setIsAdvancedSearching(false)
    }
  }

  const handleSignIn = () => {
    navigate('/signin')
  }

  const handleSignUp = () => {
    navigate('/signup')
  }

  const handleSignOut = () => {
    localStorage.removeItem('plm_token')
    localStorage.removeItem('plm_profile_id')
    localStorage.removeItem('profile')
    setProfile(null)
  }

  return (
    <div style={darkStyles.container}>
      {/* Google Font */}
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,600&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet" />
      
      {/* Header */}
      <nav style={darkStyles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button onClick={() => navigate('/groups')} style={darkStyles.navLink}>Groups</button>
          <button onClick={() => navigate('/chat')} style={darkStyles.navLink}>Messages</button>
          <button onClick={() => navigate('/profile')} style={darkStyles.navLink}>
            {profile?.display_name || 'Profile'}
          </button>
          <button onClick={() => navigate('/agents')} style={darkStyles.navLink}>Agents</button>
        </div>
        <div>
          {!profile ? (
            <>
              <button onClick={handleSignIn} style={darkStyles.headerBtn}>Sign In</button>
              <button onClick={handleSignUp} style={{...darkStyles.headerBtn, ...darkStyles.headerBtnPrimary}}>Sign Up</button>
            </>
          ) : (
            <button onClick={handleSignOut} style={darkStyles.headerBtn}>Sign Out</button>
          )}
        </div>
      </nav>

      {/* Tagline */}
      <div style={darkStyles.tagline}>
        <div style={darkStyles.taglineLine}></div>
        <span style={darkStyles.taglineText}>A Search Engine for People Who Want to Be Found</span>
      </div>

      {/* Title */}
      <h1 style={darkStyles.title}>
        <span style={{display: 'block'}}>people</span>
        <span style={{display: 'block'}}>like me.</span>
      </h1>

      {/* Hero Image - now with proper styling */}
      <div style={darkStyles.heroImageContainer}>
        <img src="/people_cropped.png" alt="" style={darkStyles.heroImage} />
      </div>

      {/* Search Section */}
      <div style={darkStyles.searchBar}>
        <input
          type="text"
          style={darkStyles.searchInput}
          placeholder="describe who you're looking for..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button style={darkStyles.searchBtn} onClick={handleSearch}>
          <SearchIcon />
        </button>
      </div>

      {/* Search Meta */}
      <div style={darkStyles.searchMeta}>
        <button style={darkStyles.locationBtn}>
          <span style={darkStyles.locationDot}></span>
          <span>Planet Earth</span>
        </button>
        <button style={darkStyles.advancedToggle} onClick={toggleAdvancedSearch}>
          Advanced
          <ChevronIcon isOpen={advancedSearchOpen} />
        </button>
      </div>

      {/* Distance Selector */}
      <div style={darkStyles.distanceSelector}>
        <span>Within</span>
        <select style={darkStyles.distanceSelect}>
          <option>10</option>
          <option>25</option>
          <option selected>50</option>
          <option>100</option>
          <option>250</option>
          <option>Any distance</option>
        </select>
        <span>miles</span>
      </div>

      {/* Filter Pills */}
      <div style={darkStyles.filters}>
        {['Friends', 'Dating', 'Co-living', 'Collaborators'].map((filter) => (
          <button
            key={filter}
            style={{
              ...darkStyles.filterPill,
              ...(searchIntent === filter.toLowerCase() ? darkStyles.filterPillActive : {})
            }}
            onClick={() => setSearchIntent(filter.toLowerCase())}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Find My People */}
      <div style={darkStyles.findPeopleContainer}>
        <button style={darkStyles.findPeopleBtn} onClick={() => navigate(profile ? '/find-my-people' : '/signin')}>
          <span>🔮</span>
          <span>Find My People</span>
        </button>
      </div>

      {/* Advanced Search Panel */}
      {advancedSearchOpen && (
        <div style={darkStyles.advancedPanel}>
          {searchRows.map((row, index) => (
            <div key={row.id} style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="text"
                  value={row.query}
                  onChange={(e) => updateSearchRow(index, 'query', e.target.value)}
                  placeholder={`Search term ${index + 1}`}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    borderBottom: '1px dashed #6a6660',
                    color: '#e8e4dc',
                    padding: '0.75rem 0',
                    fontSize: '1rem',
                    fontFamily: "Courier Prime, monospace",
                    outline: 'none',
                  }}
                />
                {searchRows.length > 1 && (
                  <button
                    onClick={() => removeSearchRow(index)}
                    style={{
                      width: '32px',
                      height: '32px',
                      border: '1px dashed #6a6660',
                      background: 'transparent',
                      color: '#a8a49c',
                      cursor: 'pointer',
                      fontSize: '1.2rem',
                    }}
                  >
                    −
                  </button>
                )}
                {index === searchRows.length - 1 && searchRows.length < 15 && (
                  <button
                    onClick={addSearchRow}
                    style={{
                      width: '32px',
                      height: '32px',
                      border: '1px dashed #6a6660',
                      background: 'transparent',
                      color: '#a8a49c',
                      cursor: 'pointer',
                      fontSize: '1.2rem',
                    }}
                  >
                    +
                  </button>
                )}
              </div>
            </div>
          ))}
          
          <div style={darkStyles.categoryContainer}>
            {['friends', 'dates', 'groups'].map((category) => (
              <button
                key={category}
                style={{
                  ...darkStyles.categoryBtn,
                  ...(selectedCategories.includes(category) ? darkStyles.categoryBtnActive : {})
                }}
                onClick={() => toggleCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1rem' }}>
            <button
              onClick={handleAdvancedSearch}
              disabled={isAdvancedSearching}
              style={{
                ...darkStyles.searchActionBtn,
                opacity: isAdvancedSearching ? 0.5 : 1,
                cursor: isAdvancedSearching ? 'not-allowed' : 'pointer',
              }}
            >
              {isAdvancedSearching ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer style={darkStyles.footer}>
        <p style={darkStyles.footerText}>It's stupid we had to build this site.</p>
        <p style={darkStyles.footerSubtext}>Literally not an engagement farm. A public good.</p>
      </footer>

      {/* Stats Card */}
      <div style={darkStyles.statsCard}>
        <div style={darkStyles.statsNumber}>4.2k</div>
        <div style={darkStyles.statsLabel}>People Wanting<br/>to Be Found</div>
      </div>
    </div>
  )
}