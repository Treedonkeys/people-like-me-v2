// API service for People Like Me backend
// API URL - uses env var or defaults to local dev
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function fetchWithError(url, options = {}) {
  let response
  try {
    // Get auth token from localStorage
    const token = localStorage.getItem('plm_token');
    const profileId = localStorage.getItem('plm_profile_id');
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    
    // Add auth token if available
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    // Add profile ID header if available
    if (profileId) {
      headers['X-Profile-Id'] = profileId;
    }
    
    response = await fetch(`${API_URL}${url}`, {
      ...options,
      headers,
    })
  } catch (networkError) {
    // Network errors (connection refused, CORS, etc.)
    throw new Error(`Network error: ${networkError.message}. Is the backend running on ${API_URL}?`)
  }
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }))
    // Handle Pydantic validation errors (detail is an array)
    let message
    if (Array.isArray(errorData.detail)) {
      // Format validation errors
      message = errorData.detail.map(err => {
        const field = err.loc?.join('.') || 'field'
        return `${field}: ${err.msg}`
      }).join('; ')
    } else if (typeof errorData.detail === 'string') {
      message = errorData.detail
    } else {
      message = JSON.stringify(errorData)
    }
    throw new Error(message || `HTTP ${response.status}`)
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
      search_tokens: options.searchTokens || null,  // For secret interest matching
      ...options,
    }),
  }),
  
  // Search by secret interest (returns profiles with matching search_tokens)
  searchBySecretInterest: (searchToken, options = {}) => 
    fetchWithError(`/profiles/search/secret?token=${encodeURIComponent(searchToken)}&limit=${options.limit || 20}&requesting_profile_id=${options.requestingProfileId || ''}`),
  
  // Check for secret matches between two profiles
  checkSecretMatches: (profileId, otherProfileId) => {
    const url = `/profiles/${profileId}/secret-matches?other_profile_id=${otherProfileId}`
    return fetchWithError(url)
  },
  
  // Search profiles by name (exact/partial match)
  searchProfilesByName: (query, limit = 20) => 
    fetchWithError(`/profiles/search/name?q=${encodeURIComponent(query)}&limit=${limit}`),
  
  // Health check
  health: () => fetchWithError('/health'),
  
  // Groups
  searchGroups: (query, profileId, options = {}) => {
    let url = `/groups/search?q=${encodeURIComponent(query)}&limit=${options.limit || 20}&min_similarity=${options.minSimilarity || 0.3}`
    if (profileId) url += `&requesting_profile_id=${profileId}`
    return fetchWithError(url)
  },
  
  listGroups: (profileId, options = {}) => {
    let url = `/groups?limit=${options.limit || 20}&offset=${options.offset || 0}`
    if (profileId) url += `&requesting_profile_id=${profileId}`
    return fetchWithError(url)
  },
  
  getGroup: (id, profileId) => {
    let url = `/groups/${id}`
    if (profileId) url += `?requesting_profile_id=${profileId}`
    return fetchWithError(url)
  },
  
  createGroup: (groupData, creatorId) => fetchWithError(`/groups?creator_id=${creatorId}`, {
    method: 'POST',
    body: JSON.stringify(groupData),
  }),
  
  updateGroup: (id, updates) => fetchWithError(`/groups/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  }),
  
  joinGroup: (id, profileId) => fetchWithError(`/groups/${id}/join?profile_id=${profileId}`, {
    method: 'POST',
  }),
  
  getGroupMembers: (id) => fetchWithError(`/groups/${id}/members`),

  // Email/Password Auth
  loginEmail: (email, password) => fetchWithError('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),

  registerEmail: (email, password, name) => fetchWithError('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  }),

  // SIWE Auth
  getNonce: () => fetchWithError('/auth/nonce'),

  verifySiwe: (message, signature) => {
    console.log('verifySiwe called with message type:', typeof message)
    return fetchWithError('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ message, signature }),
    })
  },

  // Group Posts
  getGroupPosts: (groupId, profileId, limit = 20, offset = 0) => {
    let url = `/groups/${groupId}/posts?limit=${limit}&offset=${offset}`
    if (profileId) url += `&requesting_profile_id=${profileId}`
    return fetchWithError(url)
  },
  
  createGroupPost: (groupId, content, profileId, parentId = null) => fetchWithError(
    `/groups/${groupId}/posts?profile_id=${profileId}`,
    {
      method: 'POST',
      body: JSON.stringify({ content, parent_id: parentId })
    }
  ),
  
  updateGroupPost: (groupId, postId, updates, profileId) => fetchWithError(
    `/groups/${groupId}/posts/${postId}?profile_id=${profileId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates)
    }
  ),
  
  deleteGroupPost: (groupId, postId, profileId) => fetchWithError(
    `/groups/${groupId}/posts/${postId}?profile_id=${profileId}`,
    { method: 'DELETE' }
  ),
  
  leaveGroup: (groupId, profileId) => fetchWithError(
    `/groups/${groupId}/leave?profile_id=${profileId}`,
    { method: 'POST' }
  ),
  
  removeGroupMember: (groupId, memberProfileId, adminProfileId) => fetchWithError(
    `/groups/${groupId}/members/${memberProfileId}?admin_profile_id=${adminProfileId}`,
    { method: 'DELETE' }
  ),
  
  updateMemberRole: (groupId, memberProfileId, role, adminProfileId) => fetchWithError(
    `/groups/${groupId}/members/${memberProfileId}/role?role=${role}&admin_profile_id=${adminProfileId}`,
    { method: 'PATCH' }
  ),
  
  // Channels
  getChannels: (groupId, profileId) => {
    let url = `/groups/${groupId}/channels`
    if (profileId) url += `?requesting_profile_id=${profileId}`
    return fetchWithError(url)
  },
  
  createChannel: (groupId, name, description, channelType, profileId) => fetchWithError(
    `/groups/${groupId}/channels?profile_id=${profileId}`,
    {
      method: 'POST',
      body: JSON.stringify({ name, description, channel_type: channelType })
    }
  ),
  
  updateChannel: (groupId, channelId, updates, profileId) => fetchWithError(
    `/groups/${groupId}/channels/${channelId}?profile_id=${profileId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates)
    }
  ),
  
  deleteChannel: (groupId, channelId, profileId) => fetchWithError(
    `/groups/${groupId}/channels/${channelId}?profile_id=${profileId}`,
    { method: 'DELETE' }
  ),
  
  // Channel Messages
  getChannelMessages: (groupId, channelId, profileId, limit = 50, offset = 0) => {
    let url = `/groups/${groupId}/channels/${channelId}/messages?limit=${limit}&offset=${offset}`
    if (profileId) url += `&requesting_profile_id=${profileId}`
    return fetchWithError(url)
  },
  
  createChannelMessage: (groupId, channelId, content, profileId, parentId = null) => fetchWithError(
    `/groups/${groupId}/channels/${channelId}/messages?profile_id=${profileId}`,
    {
      method: 'POST',
      body: JSON.stringify({ content, parent_id: parentId })
    }
  ),
  
  deleteChannelMessage: (groupId, channelId, messageId, profileId) => fetchWithError(
    `/groups/${groupId}/channels/${channelId}/messages/${messageId}?profile_id=${profileId}`,
    { method: 'DELETE' }
  ),

  // Conversations / Messaging
  getConversations: (profileId) => fetchWithError(`/conversations?current_profile_id=${profileId}`),
  
  createConversation: (participantId, profileId) => fetchWithError(
    `/conversations?participant_id=${participantId}&current_profile_id=${profileId}`,
    { method: 'POST', body: JSON.stringify({}) }
  ),
  
  getMessages: (conversationId, profileId, limit = 50) => 
    fetchWithError(`/conversations/${conversationId}/messages?current_profile_id=${profileId}&limit=${limit}`),
  
  sendMessage: (conversationId, content, profileId) => fetchWithError(
    `/conversations/${conversationId}/messages?current_profile_id=${profileId}&content=${encodeURIComponent(content)}`,
    { method: 'POST' }
  ),
  
  markMessageRead: (messageId, profileId) => fetchWithError(
    `/conversations/messages/${messageId}/read?current_profile_id=${profileId}`,
    { method: 'PATCH' }
  ),
  
  markConversationRead: (conversationId, profileId) => fetchWithError(
    `/conversations/messages/batch-read?conversation_id=${conversationId}&current_profile_id=${profileId}`,
    { method: 'POST' }
  ),
  
  // Generic GET
  get: (url) => fetchWithError(url, { method: 'GET' }),
  
  // Matches
  getPendingMatches: () => fetchWithError('/matches/pending'),
  requestMatch: (targetId, profileId) => fetchWithError(`/matches/request?target_id=${targetId}&requester_id=${profileId}`, { method: 'POST' }),
  respondToMatch: (matchId, action, profileId) => fetchWithError(`/matches/${matchId}/respond?action=${action}&responder_id=${profileId}`, { method: 'POST' }),
  getMatches: (profileId) => fetchWithError(`/matches?profile_id=${profileId}`),
}

// Simple store for auth (replace with proper auth later)
export const authStore = {
  getProfileId: () => localStorage.getItem('plm_profile_id'),
  setProfileId: (id) => localStorage.setItem('plm_profile_id', id),
  getToken: () => localStorage.getItem('plm_token'),
  setToken: (token) => localStorage.setItem('plm_token', token),
  clear: () => {
    localStorage.removeItem('plm_profile_id');
    localStorage.removeItem('plm_token');
  },
  getToken: () => localStorage.getItem('plm_token'),
  setToken: (token) => localStorage.setItem('plm_token', token),
}
