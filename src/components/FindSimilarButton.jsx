import { useState } from 'react';
import { api } from '../services/api';

export function FindSimilarButton({ onResults }) {
  const [loading, setLoading] = useState(false);
  const [radius, setRadius] = useState(50); // km

  const handleFindSimilar = async () => {
    setLoading(true);
    try {
      const response = await api.get('/search/similar-nearby', {
        params: { radius_km: radius, limit: 20 }
      });
      onResults?.(response.data);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to find similar people';
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <select 
        value={radius} 
        onChange={(e) => setRadius(Number(e.target.value))}
        className="px-3 py-2 border rounded bg-white"
      >
        <option value={10}>Within 10 km</option>
        <option value={25}>Within 25 km</option>
        <option value={50}>Within 50 km</option>
        <option value={100}>Within 100 km</option>
        <option value={250}>Within 250 km</option>
      </select>
      <button 
        onClick={handleFindSimilar}
        disabled={loading}
        className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50 font-medium flex items-center gap-2"
      >
        {loading ? (
          <>
            <span className="animate-spin">⟳</span> Finding...
          </>
        ) : (
          <>🔮 Find My People</>
        )}
      </button>
    </div>
  );
}

export function SimilarPeopleResults({ results, onProfileClick }) {
  if (!results || results.length === 0) {
    return (
      <div className="text-gray-500 text-center py-8">
        No similar people found nearby. Try expanding your search radius!
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-800">
        Found {results.length} people like you
      </h3>
      <div className="grid gap-4">
        {results.map((person) => (
          <div 
            key={person.id}
            onClick={() => onProfileClick?.(person.id)}
            className="p-4 border rounded-lg hover:shadow-md cursor-pointer transition-shadow bg-white"
          >
            <div className="flex items-start gap-4">
              {person.photos?.[0] ? (
                <img 
                  src={person.photos[0]} 
                  alt={person.display_name}
                  className="w-16 h-16 rounded-full object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-2xl">
                  👤
                </div>
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-lg">{person.display_name}</h4>
                  {person._match_status === 'accepted' && (
                    <span className="text-green-500 text-sm">✓ Connected</span>
                  )}
                  {person._match_status === 'pending' && (
                    <span className="text-amber-500 text-sm">⏳ Pending</span>
                  )}
                </div>
                <p className="text-sm text-gray-600">{person.location_name}</p>
                <div className="flex items-center gap-4 mt-2 text-sm">
                  <span className="text-purple-600 font-medium">
                    {Math.round(person._similarity * 100)}% match
                  </span>
                  {person._distance_km && (
                    <span className="text-gray-500">
                      {person._distance_km} km away
                    </span>
                  )}
                </div>
                {person.interests && person.interests.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {person.interests.slice(0, 5).map((interest, i) => (
                      <span 
                        key={i}
                        className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-full"
                      >
                        {typeof interest === 'string' ? interest : interest.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
