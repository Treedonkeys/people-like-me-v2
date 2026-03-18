import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { authStore } from '../services/api'
import Navigation from '../components/Navigation'
import SecretMatchBanner from '../components/SecretMatchBanner'

const Chat = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const conversationId = searchParams.get('conversation')
  const userId = searchParams.get('user')
  
  const [profile, setProfile] = useState(null)
  const [conversations, setConversations] = useState([])
  const [activeConversation, setActiveConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [wsConnected, setWsConnected] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [dmFeeRequired, setDmFeeRequired] = useState(null)
  const [pendingMessage, setPendingMessage] = useState(null)
  
  const messagesEndRef = useRef(null)
  const wsRef = useRef(null)
  const messagesContainerRef = useRef(null)
  
  const profileId = authStore.getProfileId()
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
  
  // Redirect if not logged in
  useEffect(() => {
    if (!profileId) {
      navigate('/')
      return
    }
    
    // Load current profile
    fetch(`${API_URL}/profiles/${profileId}`)
      .then(r => r.json())
      .then(setProfile)
      .catch(console.error)
  }, [profileId, navigate])
  
  // Load conversations
  useEffect(() => {
    if (!profileId) return
    
    const loadConversations = async () => {
      try {
        const res = await fetch(`${API_URL}/conversations?current_profile_id=${profileId}`)
        if (!res.ok) throw new Error('Failed to load conversations')
        const data = await res.json()
        setConversations(data)
        
        // If we have a conversation ID in URL, select it
        if (conversationId) {
          const conv = data.find(c => c.id === conversationId)
          if (conv) {
            setActiveConversation(conv)
          }
        }
      } catch (err) {
        console.error('Error loading conversations:', err)
      } finally {
        setIsLoading(false)
      }
    }
    
    loadConversations()
  }, [profileId, conversationId])
  
  // Start conversation from user ID
  useEffect(() => {
    if (!userId || !profileId) return
    
    const startConversation = async () => {
      try {
        const res = await fetch(
          `${API_URL}/conversations?participant_id=${userId}&current_profile_id=${profileId}`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' } }
        )
        if (!res.ok) throw new Error('Failed to start conversation')
        const data = await res.json()
        navigate(`/chat?conversation=${data.conversation_id}`, { replace: true })
      } catch (err) {
        console.error('Error starting conversation:', err)
      }
    }
    
    startConversation()
  }, [userId, profileId, navigate])
  
  // Load messages for active conversation
  useEffect(() => {
    if (!activeConversation?.id || !profileId) return
    
    const loadMessages = async () => {
      try {
        const res = await fetch(
          `${API_URL}/conversations/${activeConversation.id}/messages?current_profile_id=${profileId}&limit=50`
        )
        if (!res.ok) throw new Error('Failed to load messages')
        const data = await res.json()
        setMessages(data.messages)
        setHasMore(data.has_more)
        
        // Mark messages as read
        await fetch(
          `${API_URL}/conversations/messages/batch-read?conversation_id=${activeConversation.id}&current_profile_id=${profileId}`,
          { method: 'POST' }
        )
      } catch (err) {
        console.error('Error loading messages:', err)
      }
    }
    
    loadMessages()
  }, [activeConversation?.id, profileId])
  
  // WebSocket connection
  useEffect(() => {
    if (!profileId) return
    
    const ws = new WebSocket(`${API_URL.replace('http', 'ws')}/conversations/ws?profile_id=${profileId}`)
    wsRef.current = ws
    
    ws.onopen = () => {
      console.log('WebSocket connected')
      setWsConnected(true)
    }
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      
      if (data.type === 'error') {
        // Show error - could be DM fee required
        if (data.error?.includes('fee required')) {
          // Extract fee amount from error message
          const match = data.error.match(/(\d+) cents/)
          const amount = match ? parseInt(match[1]) : 100
          setDmFeeRequired({ amount })
          // Restore pending message
          if (pendingMessage) {
            setNewMessage(pendingMessage.content)
          }
        } else {
          alert(data.error || 'Failed to send message')
          // Restore pending message on other errors
          if (pendingMessage) {
            setNewMessage(pendingMessage.content)
          }
        }
        setPendingMessage(null)
      } else if (data.type === 'new_message') {
        const msg = data.message
        
        // If it's for the active conversation, add it
        if (activeConversation && msg.conversation_id === activeConversation.id) {
          setMessages(prev => [...prev, msg])
          
          // Mark as read if we're viewing it
          fetch(
            `${API_URL}/conversations/messages/${msg.id}/read?current_profile_id=${profileId}`,
            { method: 'PATCH' }
          ).catch(console.error)
        }
        
        // Update conversation list
        setConversations(prev => prev.map(c => {
          if (c.id === msg.conversation_id) {
            return {
              ...c,
              last_message_at: msg.created_at,
              last_message_content: msg.content,
              last_message_sender_id: msg.sender_id,
              unread_count: activeConversation?.id === msg.conversation_id ? 0 : (c.unread_count || 0) + 1
            }
          }
          return c
        }))
      } else if (data.type === 'message_sent') {
        // Our message was confirmed sent
        const msg = data.message
        setMessages(prev => [...prev, msg])
        setPendingMessage(null) // Clear pending on success
        
        // Update conversation list
        setConversations(prev => prev.map(c => {
          if (c.id === msg.conversation_id) {
            return {
              ...c,
              last_message_at: msg.created_at,
              last_message_content: msg.content,
              last_message_sender_id: msg.sender_id
            }
          }
          return c
        }))
      }
    }
    
    ws.onclose = () => {
      console.log('WebSocket disconnected')
      setWsConnected(false)
    }
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
      setWsConnected(false)
    }
    
    return () => {
      ws.close()
    }
  }, [profileId, activeConversation?.id])
  
  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])
  
  const handleSend = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || !activeConversation || isSending) return
    
    setIsSending(true)
    const content = newMessage.trim()
    setNewMessage('')
    
    // Send via WebSocket if connected
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'message',
        conversation_id: activeConversation.id,
        content: content
      }))
      // Store pending message in case of error
      setPendingMessage({ content, conversationId: activeConversation.id })
    } else {
      // Fallback to HTTP
      try {
        const res = await fetch(
          `${API_URL}/conversations/${activeConversation.id}/messages?current_profile_id=${profileId}&content=${encodeURIComponent(content)}`,
          { method: 'POST' }
        )
        if (res.status === 402) {
          // Payment required
          setPendingMessage({ content, conversationId: activeConversation.id })
          setDmFeeRequired({ amount: 100 }) // Will get actual amount from error
          setNewMessage(content) // Restore message
        } else if (!res.ok) {
          throw new Error('Failed to send message')
        } else {
          const data = await res.json()
          setMessages(prev => [...prev, data])
        }
      } catch (err) {
        console.error('Error sending message:', err)
        setNewMessage(content) // Restore message on error
      }
    }
    
    setIsSending(false)
  }
  
  const selectConversation = (conv) => {
    setActiveConversation(conv)
    navigate(`/chat?conversation=${conv.id}`, { replace: true })
    
    // Mark as read in UI
    setConversations(prev => prev.map(c => 
      c.id === conv.id ? { ...c, unread_count: 0 } : c
    ))
  }
  
  const formatTime = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const now = new Date()
    const isToday = date.toDateString() === now.toDateString()
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }
  
  if (!profileId) {
    return (
      <div className="min-h-screen bg-[#F1EEE3] flex items-center justify-center">
        <p style={{ fontFamily: 'Courier Prime, monospace' }}>Please sign in to view messages</p>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-[#F1EEE3]">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 flex justify-between items-center px-6 py-4 z-50 bg-[#F1EEE3]/80 backdrop-blur-sm border-b border-dashed border-[#2a2a2a]/20">
        <button 
          onClick={() => navigate('/')}
          className="text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          ← Home
        </button>
        <h1 className="text-xl tracking-[0.1em] text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
          Messages
        </h1>
        <div className="flex items-center gap-2">
          {wsConnected ? (
            <span className="w-2 h-2 rounded-full bg-green-500" title="Connected" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-[#aaa]" title="Disconnected" />
          )}
        </div>
      </header>
      
      <div className="pt-16 flex h-[calc(100vh-64px)]">
        {/* Sidebar - Conversations */}
        <div className="w-80 border-r border-dashed border-[#2a2a2a]/20 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              Loading...
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-4 text-center text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              No conversations yet
              <p className="text-xs mt-2 opacity-70">
                Visit a profile to start messaging
              </p>
            </div>
          ) : (
            conversations.map(conv => (
              <button
                key={conv.id}
                onClick={() => selectConversation(conv)}
                className={`w-full p-4 text-left border-b border-dashed border-[#2a2a2a]/10 hover:bg-[#2a2a2a]/5 transition-colors ${
                  activeConversation?.id === conv.id ? 'bg-[#2a2a2a]/10' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-dashed border-[#2a2a2a]/50 flex-shrink-0">
                    {conv.other_participant.photos?.[0] ? (
                      <img 
                        src={conv.other_participant.photos[0]} 
                        alt={conv.other_participant.display_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-lg bg-[#F1EEE3]">
                        👤
                      </div>
                    )}
                  </div>
                  
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-[#2a2a2a] truncate" style={{ fontFamily: 'Courier Prime, monospace' }}>
                        {conv.other_participant.display_name}
                      </span>
                      {conv.last_message_at && (
                        <span className="text-xs text-[#5a5a5a] flex-shrink-0 ml-2">
                          {formatTime(conv.last_message_at)}
                        </span>
                      )}
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-sm text-[#5a5a5a] truncate" style={{ fontFamily: 'Courier Prime, monospace' }}>
                        {conv.last_message_content || 'No messages yet'}
                      </span>
                      {conv.unread_count > 0 && (
                        <span className="ml-2 px-1.5 py-0.5 text-xs bg-[#2a2a2a] text-[#F1EEE3] rounded-full flex-shrink-0">
                          {conv.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
        
        {/* Main chat area */}
        <div className="flex-1 flex flex-col">
          {activeConversation ? (
            <>
              {/* Chat header */}
              <div className="p-4 border-b border-dashed border-[#2a2a2a]/20">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-dashed border-[#2a2a2a]/50">
                    {activeConversation.other_participant.photos?.[0] ? (
                      <img 
                        src={activeConversation.other_participant.photos[0]} 
                        alt={activeConversation.other_participant.display_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-lg bg-[#F1EEE3]">
                        👤
                      </div>
                    )}
                  </div>
                  <div>
                    <h2 className="font-medium text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                      {activeConversation.other_participant.display_name}
                    </h2>
                    <button
                      onClick={() => navigate(`/profile?id=${activeConversation.other_participant.id}`)}
                      className="text-xs text-[#5a5a5a] hover:text-[#2a2a2a] underline"
                      style={{ fontFamily: 'Courier Prime, monospace' }}
                    >
                      View profile
                    </button>
                  </div>
                </div>
                
                {/* Secret match banner in chat */}
                <div className="mt-3">
                  <SecretMatchBanner 
                    profileId={profileId}
                    otherProfileId={activeConversation.other_participant.id}
                  />
                </div>
              </div>
              
              {/* Messages */}
              <div 
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto p-4 space-y-4"
              >
                {messages.length === 0 ? (
                  <div className="text-center text-[#5a5a5a] py-8" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    No messages yet. Say hello! 👋
                  </div>
                ) : (
                  messages.map((msg, index) => {
                    const isMe = msg.sender_id === profileId
                    const showTime = index === messages.length - 1 || 
                      new Date(msg.created_at).getTime() - new Date(messages[index + 1]?.created_at).getTime() > 5 * 60 * 1000
                    
                    return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] ${isMe ? 'text-right' : 'text-left'}`}>
                          <div 
                            className={`inline-block px-4 py-2 rounded-lg ${
                              isMe 
                                ? 'bg-[#2a2a2a] text-[#F1EEE3]' 
                                : 'bg-white/50 border border-dashed border-[#2a2a2a]/30'
                            }`}
                            style={{ fontFamily: 'Courier Prime, monospace' }}
                          >
                            {msg.content}
                          </div>
                          {showTime && (
                            <div className="text-xs text-[#5a5a5a] mt-1 px-1">
                              {formatTime(msg.created_at)}
                              {isMe && msg.is_read && (
                                <span className="ml-1">✓</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
              
              {/* Input */}
              <div className="p-4 border-t border-dashed border-[#2a2a2a]/20">
                <form onSubmit={handleSend} className="flex gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2 bg-transparent border border-dashed border-[#2a2a2a]/50 rounded-lg focus:outline-none focus:border-[#2a2a2a]"
                    style={{ fontFamily: 'Courier Prime, monospace' }}
                    disabled={isSending}
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim() || isSending}
                    className="px-4 py-2 border border-dashed border-[#2a2a2a] rounded-lg text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ fontFamily: 'Courier Prime, monospace' }}
                  >
                    {isSending ? '...' : 'Send'}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              <div className="text-center">
                <p className="mb-2">Select a conversation or start a new one</p>
                <p className="text-sm opacity-70">Visit someone's profile to send a message</p>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* DM Fee Modal */}
      {dmFeeRequired && (
        <div className="fixed inset-0 bg-[#F1EEE3]/95 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#F1EEE3] border-2 border-dashed border-[#2a2a2a] rounded-lg p-6 max-w-sm w-full">
            <h3 className="text-lg mb-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
              DM Fee Required
            </h3>
            <p className="text-sm text-[#5a5a5a] mb-6" style={{ fontFamily: 'Courier Prime, monospace' }}>
              You've used your free first message. To continue this conversation, 
              pay ${(dmFeeRequired.amount / 100).toFixed(2)} or wait for them to reply.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => { setDmFeeRequired(null); setPendingMessage(null); }}
                className="flex-1 py-2 border border-dashed border-[#aaa] rounded text-[#5a5a5a] hover:border-[#2a2a2a] hover:text-[#2a2a2a] transition-colors"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  // For MVP: simulate payment and proceed
                  setDmFeeRequired(null)
                  // Retry sending the message
                  if (pendingMessage && wsRef.current?.readyState === WebSocket.OPEN) {
                    // Mark fee as paid (in production, would verify payment)
                    fetch(`${API_URL}/conversations/${pendingMessage.conversationId}/pay-fee?current_profile_id=${profileId}`, { method: 'POST' })
                      .then(() => {
                        wsRef.current.send(JSON.stringify({
                          type: 'message',
                          conversation_id: pendingMessage.conversationId,
                          content: pendingMessage.content
                        }))
                        setPendingMessage(null)
                      })
                      .catch(err => {
                        console.error('Payment failed:', err)
                        alert('Payment failed. Please try again.')
                      })
                  }
                }}
                className="flex-1 py-2 border border-dashed border-[#2a2a2a] rounded bg-[#2a2a2a] text-[#F1EEE3] hover:bg-[#3a3a3a] transition-colors"
                style={{ fontFamily: 'Courier Prime, monospace' }}
              >
                Pay ${(dmFeeRequired.amount / 100).toFixed(2)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Chat
