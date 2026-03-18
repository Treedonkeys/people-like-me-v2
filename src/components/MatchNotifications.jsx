import { useState, useEffect } from 'react';
import { api, authStore } from '../services/api';

export function MatchNotifications() {
  const [pending, setPending] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    fetchPending();
    // Poll every 30 seconds
    const interval = setInterval(fetchPending, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchPending = async () => {
    try {
      const data = await api.getPendingMatches();
      setPending(data || []);
    } catch (err) {
      console.error('Failed to fetch pending matches:', err);
      setPending([]);
    }
  };

  const handleRespond = async (matchId, action) => {
    try {
      const profileId = authStore.getProfileId();
      await api.respondToMatch(matchId, action, profileId);
      // Remove from pending
      setPending(pending.filter(m => m.id !== matchId));
    } catch (err) {
      alert(err.message || 'Failed to respond');
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 hover:bg-gray-100 rounded-full"
      >
        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {pending.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {pending.length > 9 ? '9+' : pending.length}
          </span>
        )}
      </button>

      {showDropdown && pending.length > 0 && (
        <>
          <div 
            className="fixed inset-0 z-10"
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 mt-2 w-80 bg-white border rounded-lg shadow-lg z-20 max-h-96 overflow-y-auto">
            <div className="p-3 border-b bg-gray-50">
              <h3 className="font-semibold text-gray-800">
                Connection Requests ({pending.length})
              </h3>
            </div>
            <div className="divide-y">
              {pending.map((match) => (
                <div key={match.id} className="p-3 hover:bg-gray-50">
                  <div className="flex items-start gap-3">
                    {match.requester?.photos?.[0] ? (
                      <img 
                        src={match.requester.photos[0]}
                        alt={match.requester.display_name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                        👤
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {match.requester?.display_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {match.requester?.location_name}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => handleRespond(match.id, 'accept')}
                          className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleRespond(match.id, 'deny')}
                          className="px-3 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400"
                        >
                          Deny
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {showDropdown && pending.length === 0 && (
        <>
          <div 
            className="fixed inset-0 z-10"
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 mt-2 w-64 bg-white border rounded-lg shadow-lg z-20 p-4 text-center text-gray-500">
            No pending requests
          </div>
        </>
      )}
    </div>
  );
}
