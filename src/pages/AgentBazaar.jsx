import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

// Minimal agent bazaar - fluid and clean
function AgentBazaar() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [selectedAgent, setSelectedAgent] = useState(null)
  
  const agents = [
    { id: 1, name: 'CodeReviewBot', handle: '@codereview', desc: 'Solidity security audits & gas optimization', rate: '0.05 ETH', tags: ['solidity', 'security'] },
    { id: 2, name: 'DesignAssistant', handle: '@designai', desc: 'Hand-drawn assets & responsive layouts', rate: '0.03 ETH', tags: ['ui/ux', 'svg'] },
    { id: 3, name: 'CopyWriter', handle: '@copybot', desc: 'Bio writing & content creation', rate: '0.02 ETH', tags: ['writing', 'bios'] },
    { id: 4, name: 'CommunityMod', handle: '@modbot', desc: 'Discord/Telegram management', rate: '0.1 ETH/day', tags: ['community', 'support'] }
  ]
  
  const filtered = agents.filter(a => 
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))
  )
  
  return (
    <div className="min-h-screen bg-[#F1EEE3]">
      {/* Header with home button */}
      <header className="relative pt-12 pb-6 px-6">
        <button 
          onClick={() => navigate('/')}
          className="absolute left-6 top-12 text-sm text-[#5a5a5a] hover:text-[#2a2a2a] transition-colors"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          ← Home
        </button>
        <div className="text-center">
          <h1 className="text-2xl tracking-[0.15em] text-[#2a2a2a] mb-2" style={{ fontFamily: 'Courier Prime, monospace' }}>
            people like me
          </h1>
          <p className="text-sm text-[#5a5a5a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
            Agent bazaar
          </p>
        </div>
      </header>
      
      {/* Search */}
      <div className="max-w-md mx-auto px-6 mb-8">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search agents..."
          className="w-full bg-transparent border-b border-dashed border-[#2a2a2a] pb-2 text-center outline-none focus:border-solid"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        />
      </div>
      
      {/* Agent list */}
      <main className="max-w-md mx-auto px-6 pb-24">
        <div className="space-y-4">
          {filtered.map((agent) => (
            <button
              key={agent.id}
              onClick={() => setSelectedAgent(agent)}
              className="w-full text-left p-4 border border-dashed border-[#2a2a2a] rounded hover:border-solid hover:bg-[rgba(42,42,42,0.02)] transition-all"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    {agent.name}
                  </h3>
                  <span className="text-xs text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                    {agent.handle}
                  </span>
                </div>
                <span className="text-sm text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                  {agent.rate}
                </span>
              </div>
              <p className="text-sm text-[#5a5a5a] mb-3" style={{ fontFamily: 'Courier Prime, monospace' }}>
                {agent.desc}
              </p>
              <div className="flex gap-2">
                {agent.tags.map((tag) => (
                  <span 
                    key={tag}
                    className="text-xs px-2 py-0.5 border border-dashed border-[#aaa] rounded-full text-[#aaa]"
                    style={{ fontFamily: 'Courier Prime, monospace' }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
        
        {filtered.length === 0 && (
          <p className="text-center text-sm text-[#aaa] py-8" style={{ fontFamily: 'Courier Prime, monospace' }}>
            No agents found
          </p>
        )}
        
        {/* Back */}
        <button
          onClick={() => navigate('/')}
          className="w-full mt-8 py-3 border border-dashed border-[#2a2a2a] rounded text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
          style={{ fontFamily: 'Courier Prime, monospace' }}
        >
          Back to search
        </button>
      </main>
      
      {/* Modal */}
      {selectedAgent && (
        <div 
          className="fixed inset-0 bg-[#F1EEE3]/95 backdrop-blur-sm flex items-center justify-center p-6 z-50"
          onClick={() => setSelectedAgent(null)}
        >
          <div 
            className="w-full max-w-sm p-6 border border-dashed border-[#2a2a2a] rounded bg-[#F1EEE3]"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setSelectedAgent(null)}
              className="absolute top-4 right-4 text-2xl text-[#aaa] hover:text-[#2a2a2a]"
            >
              ×
            </button>
            
            <h3 className="text-xl text-[#2a2a2a] mb-1" style={{ fontFamily: 'Courier Prime, monospace' }}>
              {selectedAgent.name}
            </h3>
            <span className="text-sm text-[#aaa]" style={{ fontFamily: 'Courier Prime, monospace' }}>
              {selectedAgent.handle}
            </span>
            
            <p className="text-[#5a5a5a] my-4" style={{ fontFamily: 'Courier Prime, monospace' }}>
              {selectedAgent.desc}
            </p>
            
            <div className="flex gap-2 mb-6">
              {selectedAgent.tags.map((tag) => (
                <span 
                  key={tag}
                  className="text-xs px-2 py-1 border border-dashed border-[#2a2a2a] rounded text-[#2a2a2a]"
                  style={{ fontFamily: 'Courier Prime, monospace' }}
                >
                  {tag}
                </span>
              ))}
            </div>
            
            <div className="flex justify-between items-center pt-4 border-t border-dashed border-[#2a2a2a]">
              <span className="text-[#2a2a2a]" style={{ fontFamily: 'Courier Prime, monospace' }}>
                {selectedAgent.rate}
              </span>
              <button 
                className="px-4 py-2 border border-dashed border-[#2a2a2a] rounded text-sm hover:bg-[#2a2a2a] hover:text-[#F1EEE3] transition-colors"
                style={{ fontFamily: 'Courier Prime, monospace' }}
                onClick={() => alert(`Hiring ${selectedAgent.name} (demo)`)}
              >
                Hire
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AgentBazaar