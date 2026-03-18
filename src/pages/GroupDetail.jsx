import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api, authStore } from '../services/api'
import Navigation from '../components/Navigation'

// Icons
const HashIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M4 9h16M4 15h16M10 3v18M14 3v18"/>
  </svg>
)

const VolumeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
  </svg>
)

const AnnouncementIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 11l18-5v12L3 11z"/>
    <path d="M11.6 16.6l-3 3.4A1.5 1.5 0 0 1 6.5 19V5"/>
  </svg>
)

const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 5v14M5 12h14"/>
  </svg>
)

const CrownIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/>
  </svg>
)

const ShieldIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L4 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-8-3z"/>
  </svg>
)

const SendIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
  </svg>
)

const MoreIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="5" r="1" fill="currentColor"/>
    <circle cx="12" cy="12" r="1" fill="currentColor"/>
    <circle cx="12" cy="19" r="1" fill="currentColor"/>
  </svg>
)

function GroupDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [group, setGroup] = useState(null)
  const [channels, setChannels] = useState([])
  const [activeChannel, setActiveChannel] = useState(null)
  const [messages, setMessages] = useState([])
  const [members, setMembers] = useState([])
  const [currentProfile, setCurrentProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [newMessage, setNewMessage] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [showCreateChannel, setShowCreateChannel] = useState(false)
  const [newChannelName, setNewChannelName] = useState('')
  const [isCreatingChannel, setIsCreatingChannel] = useState(false)
  const [showMembers, setShowMembers] = useState(true)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    loadData()
  }, [id])

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadData = async () => {
    const profileId = authStore.getProfileId()
    
    try {
      // Reset state for new group
      setActiveChannel(null)
      setChannels([])
      setMessages([])
      
      // Load profile
      if (profileId) {
        try {
          const profile = await api.getProfile(profileId)
          setCurrentProfile(profile)
        } catch (err) {
          console.error('Failed to load profile:', err)
        }
      }

      // Load group
      const groupData = await api.getGroup(id, profileId)
      setGroup(groupData)

      // Load channels if member
      if (groupData.is_member || groupData.visibility === 'public') {
        const channelsData = await api.getChannels(id, profileId)
        const loadedChannels = channelsData.channels || []
        setChannels(loadedChannels)
        
        // Set first channel as active
        if (loadedChannels.length > 0) {
          setActiveChannel(loadedChannels[0])
        }
      }

      // Load members
      const membersData = await api.getGroupMembers(id)
      setMembers(membersData)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  // Load messages when channel changes
  useEffect(() => {
    if (activeChannel && currentProfile) {
      loadChannelMessages()
    }
  }, [activeChannel])

  const loadChannelMessages = async () => {
    if (!activeChannel) return
    
    try {
      const profileId = currentProfile?.id
      const messagesData = await api.getChannelMessages(id, activeChannel.id, profileId, 50)
      setMessages(messagesData.messages?.reverse() || []) // Reverse to show oldest first
    } catch (err) {
      console.error('Failed to load messages:', err)
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || !activeChannel || !currentProfile) return

    setIsSending(true)
    try {
      await api.createChannelMessage(id, activeChannel.id, newMessage, currentProfile.id)
      setNewMessage('')
      await loadChannelMessages()
    } catch (err) {
      alert(err.message)
    } finally {
      setIsSending(false)
    }
  }

  const handleCreateChannel = async (e) => {
    e.preventDefault()
    if (!newChannelName.trim() || !currentProfile) return

    setIsCreatingChannel(true)
    try {
      await api.createChannel(id, newChannelName, '', 'text', currentProfile.id)
      setNewChannelName('')
      setShowCreateChannel(false)
      
      // Reload channels
      const channelsData = await api.getChannels(id, currentProfile.id)
      setChannels(channelsData.channels || [])
    } catch (err) {
      alert(err.message)
    } finally {
      setIsCreatingChannel(false)
    }
  }

  const handleJoinGroup = async () => {
    if (!currentProfile) {
      navigate('/')
      return
    }

    try {
      await api.joinGroup(id, currentProfile.id)
      await loadData()
    } catch (err) {
      alert(err.message)
    }
  }

  const getChannelIcon = (type) => {
    switch (type) {
      case 'voice': return <VolumeIcon />
      case 'announcement': return <AnnouncementIcon />
      default: return <HashIcon />
    }
  }

  const getCurrentUserRole = () => {
    if (!currentProfile) return null
    const membership = members.find(m => m.profile_id === currentProfile.id)
    return membership?.role || null
  }

  const isAdmin = () => getCurrentUserRole() === 'admin'
  const isModerator = () => ['admin', 'moderator'].includes(getCurrentUserRole())

  const formatTime = (dateStr) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    
    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday'
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F1EEE3] flex items-center justify-center">
        <p style={{ fontFamily: 'Courier Prime, monospace' }}>Loading...</p>
      </div>
    )
  }

  if (error || !group) {
    return (
      <div className="min-h-screen bg-[#F1EEE3] px-6 py-20">
        <Navigation profile={currentProfile} />
        <div className="max-w-2xl mx-auto text-center pt-20">
          <p className="text-[#8a3a3a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
            {error || 'Group not found'}
          </p>
          <button onClick={() => navigate('/groups')} className="mt-4 nav-link">
            ← Back to Groups
          </button>
        </div>
      </div>
    )
  }

  // Not a member and not public - show join screen
  if (!group.is_member && group.visibility !== 'public') {
    return (
      <div className="min-h-screen bg-[#F1EEE3]">
        <Navigation profile={currentProfile} />
        <div className="flex items-center justify-center min-h-screen pt-16">
          <div className="text-center">
            <h1 className="text-2xl mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>{group.name}</h1>
            <p className="text-[#5a5a5a] mb-6" style={{ fontFamily: 'Courier Prime, monospace' }}>
              This is a {group.visibility} group. Join to see the content.
            </p>
            {currentProfile ? (
              <button 
                onClick={handleJoinGroup}
                className="px-6 py-3 bg-[#2a2a2a] text-[#F1EEE3] rounded hover:bg-[#3a3a3a]"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                Join Group
              </button>
            ) : (
              <button 
                onClick={() => navigate('/')}
                className="px-6 py-3 bg-[#2a2a2a] text-[#F1EEE3] rounded hover:bg-[#3a3a3a]"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                Sign In to Join
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F1EEE3] flex flex-col">
      <Navigation profile={currentProfile} />
      
      {/* Discord-style Layout */}
      <div className="flex-1 flex pt-16" style={{ height: 'calc(100vh - 64px)' }}>
        
        {/* Left Sidebar - Channels */}
        <div className="w-64 bg-[#e8e4d9] border-r border-[#9a9a8a] flex flex-col">
          {/* Group Header */}
          <div className="p-4 border-b border-[#9a9a8a]">
            <h2 className="font-medium text-[#2a2a2a] truncate" style={{ fontFamily: 'Courier Prime, monospace' }}>
              {group.name}
            </h2>
            <p className="text-xs text-[#5a5a5a] mt-1" style={{ fontFamily: 'Courier Prime, monospace' }}>
              {group.member_count || members.length} members
            </p>
          </div>
          
          {/* Channels List */}
          <div className="flex-1 overflow-y-auto p-2">
            {/* Text Channels Header */}
            <div className="flex items-center justify-between px-2 py-2">
              <span className="text-xs font-medium text-[#5a5a5a] uppercase tracking-wider" style={{ fontFamily: 'Courier Prime, monospace' }}>
                Text Channels
              </span>
              {isAdmin() && (
                <button 
                  onClick={() => setShowCreateChannel(true)}
                  className="text-[#5a5a5a] hover:text-[#2a2a2a] p-1"
                  title="Create Channel"
                >
                  <PlusIcon />
                </button>
              )}
            </div>
            
            {channels.length === 0 ? (
              <p className="text-xs text-[#5a5a5a] px-2 py-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                No channels yet
              </p>
            ) : (
              channels.map(channel => (
                <button
                  key={channel.id}
                  onClick={() => setActiveChannel(channel)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left transition-colors ${
                    activeChannel?.id === channel.id 
                      ? 'bg-[#2a2a2a] text-[#F1EEE3]' 
                      : 'text-[#5a5a5a] hover:bg-[#2a2a2a]/10 hover:text-[#2a2a2a]'
                  }`}
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  {getChannelIcon(channel.channel_type)}
                  <span className="truncate">{channel.name}</span>
                </button>
              ))
            )}
          </div>
          
          {/* Create Channel Modal */}
          {showCreateChannel && (
            <div className="p-4 border-t border-[#9a9a8a] bg-[#F1EEE3]">
              <form onSubmit={handleCreateChannel}>
                <input
                  type="text"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  placeholder="channel-name"
                  className="w-full px-3 py-2 bg-white border border-dashed border-[#aaa] rounded text-sm mb-2"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                  autoFocus
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={!newChannelName.trim() || isCreatingChannel}
                    className="flex-1 px-3 py-1.5 bg-[#2a2a2a] text-[#F1EEE3] rounded text-sm disabled:opacity-50"
                    style={{ fontFamily: 'Courier Prime, monospace' }}
                  >
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateChannel(false)}
                    className="px-3 py-1.5 border border-[#9a9a8a] rounded text-sm"
                    style={{ fontFamily: 'Courier Prime, monospace' }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
          
          {/* Current User */}
          {currentProfile && (
            <div className="p-3 border-t border-[#9a9a8a] bg-[#e0dcd1]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#2a2a2a] flex items-center justify-center text-[#F1EEE3] text-sm">
                  {currentProfile.display_name?.[0]?.toUpperCase() || '?'}
                </div>
                <span className="text-sm truncate" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  {currentProfile.display_name}
                </span>
              </div>
            </div>
          )}
        </div>
        
        {/* Center - Messages */}
        <div className="flex-1 flex flex-col bg-[#F1EEE3]">
          {/* Channel Header */}
          <div className="h-14 border-b border-[#9a9a8a] flex items-center px-4 justify-between">
            <div className="flex items-center gap-2">
              {activeChannel && (
                <>
                  {getChannelIcon(activeChannel.channel_type)}
                  <span className="font-medium" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    {activeChannel.name}
                  </span>
                  {activeChannel.description && (
                    <span className="text-sm text-[#5a5a5a] ml-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      | {activeChannel.description}
                    </span>
                  )}
                </>
              )}
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowMembers(!showMembers)}
                className="text-[#5a5a5a] hover:text-[#2a2a2a] text-sm"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                {members.length} members
              </button>
            </div>
          </div>
          
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4">
            {!activeChannel ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  Select a channel to start chatting
                </p>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <p className="text-[#5a5a5a] mb-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    No messages yet in #{activeChannel.name}
                  </p>
                  <p className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    Be the first to send a message!
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, index) => {
                  const prevMsg = messages[index - 1]
                  const showDate = !prevMsg || formatDate(prevMsg.created_at) !== formatDate(msg.created_at)
                  const sameAuthor = prevMsg && prevMsg.author.id === msg.author.id && !showDate
                  
                  return (
                    <div key={msg.id}>
                      {showDate && (
                        <div className="flex items-center gap-4 my-4">
                          <div className="flex-1 h-px bg-[#9a9a8a]/50" />
                          <span className="text-xs text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            {formatDate(msg.created_at)}
                          </span>
                          <div className="flex-1 h-px bg-[#9a9a8a]/50" />
                        </div>
                      )}
                      <div className={`flex gap-3 ${sameAuthor ? 'mt-0.5' : 'mt-4'}`}>
                        {!sameAuthor && (
                          <div 
                            className="w-10 h-10 rounded-full bg-[#2a2a2a] flex items-center justify-center text-[#F1EEE3] text-sm flex-shrink-0 cursor-pointer"
                            onClick={() => navigate(`/profile?id=${msg.author.id}`)}
                          >
                            {msg.author.display_name?.[0]?.toUpperCase() || '?'}
                          </div>
                        )}
                        <div className={`flex-1 ${sameAuthor ? '' : ''}`}>
                          {!sameAuthor && (
                            <div className="flex items-center gap-2 mb-0.5">
                              <button 
                                onClick={() => navigate(`/profile?id=${msg.author.id}`)}
                                className="font-medium text-[#2a2a2a] hover:underline"
                                style={{ fontFamily: 'Courier Prime, monospace' }}
                              >
                                {msg.author.display_name}
                              </button>
                              <span className="text-xs text-[#5a5a5a]">
                                {formatTime(msg.created_at)}
                              </span>
                            </div>
                          )}
                          <p className="text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                            {msg.content}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
          
          {/* Message Input */}
          {activeChannel && currentProfile && (
            <div className="p-4 border-t border-[#9a9a8a]">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={`Message #${activeChannel.name}`}
                  className="flex-1 px-4 py-3 bg-white border border-dashed border-[#aaa] rounded-lg focus:border-[#2a2a2a] focus:outline-none"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                  disabled={isSending}
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || isSending}
                  className="px-4 py-3 bg-[#2a2a2a] text-[#F1EEE3] rounded-lg hover:bg-[#3a3a3a] disabled:opacity-50"
                >
                  <SendIcon />
                </button>
              </form>
            </div>
          )}
        </div>
        
        {/* Right Sidebar - Members */}
        {showMembers && (
          <div className="w-64 bg-[#e8e4d9] border-l border-[#9a9a8a] flex flex-col">
            <div className="p-4 border-b border-[#9a9a8a]">
              <h3 className="text-sm font-medium text-[#5a5a5a] uppercase" style={{ fontFamily: 'Courier Prime, monospace' }}>
                Members — {members.length}
              </h3>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {/* Admin Section */}
              {members.filter(m => m.role === 'admin').map(member => (
                <div key={member.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#2a2a2a]/5 cursor-pointer" onClick={() => navigate(`/profile?id=${member.profile_id}`)}>
                  <div className="w-8 h-8 rounded-full bg-[#8a6a3a] flex items-center justify-center text-[#F1EEE3] text-sm">
                    {member.display_name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-sm text-[#2a2a2a] truncate" style={{ fontFamily: 'Courier Prime, monospace' }}>
                        {member.display_name}
                      </span>
                      <CrownIcon />
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Moderator Section */}
              {members.filter(m => m.role === 'moderator').map(member => (
                <div key={member.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#2a2a2a]/5 cursor-pointer" onClick={() => navigate(`/profile?id=${member.profile_id}`)}>
                  <div className="w-8 h-8 rounded-full bg-[#5a5a5a] flex items-center justify-center text-[#F1EEE3] text-sm">
                    {member.display_name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-sm text-[#2a2a2a] truncate" style={{ fontFamily: 'Courier Prime, monospace' }}>
                        {member.display_name}
                      </span>
                      <ShieldIcon />
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Member Section */}
              {members.filter(m => m.role === 'member').map(member => (
                <div key={member.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#2a2a2a]/5 cursor-pointer" onClick={() => navigate(`/profile?id=${member.profile_id}`)}>
                  <div className="w-8 h-8 rounded-full bg-[#2a2a2a] flex items-center justify-center text-[#F1EEE3] text-sm">
                    {member.display_name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <span className="text-sm text-[#2a2a2a] truncate" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    {member.display_name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default GroupDetail