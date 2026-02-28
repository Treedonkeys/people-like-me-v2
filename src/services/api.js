// API service for People Like Me backend
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function fetchWithError(url, options = {}) {
  const response = await fetch(`${API_URL}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }))
    const message = errorData.detail || (typeof errorData === 'object' ? JSON.stringify(errorData) : String(errorData)) || `HTTP ${response.status}`
    throw new Error(message)
  }
  
  return response.json()
}

export const api = {
  // Create profile
  createProfile: (profileData) => fetchWithError('/profiles', {
    method: 'POST',
    body: JSON.stringify(profileData),
  }),
  
  // Get profile by ID
  getProfile: (id) => fetchWithError(`/profiles/${id}`),
  
  // Update profile
  updateProfile: (id, updates) => fetchWithError(`/profiles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  }),
  
  // Search profiles
  searchProfiles: (query, options = {}) => fetchWithError('/profiles/search', {
    method: 'POST',
    body: JSON.stringify({
      query,
      limit: options.limit || 20,
      min_similarity: options.minSimilarity || 0.5,
      intent: options.intent || 'friends',
      ...options,
    }),
  }),
  
  // Health check
  health: () => fetchWithError('/health'),
}

// Simple store for auth (replace with proper auth later)
export const authStore = {
  getProfileId: () => localStorage.getItem('plm_profile_id'),
  setProfileId: (id) => localStorage.setItem('plm_profile_id', id),
  clear: () => localStorage.removeItem('plm_profile_id'),
}
