import { useState, useEffect } from 'react';
import { api } from '../services/api';

export function ConnectButton({ targetId, onStatusChange }) {
  const [status, setStatus] = useState('none'); // none, pending_sent, pending_received, accepted, denied
  const [matchId, setMatchId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkStatus();
  }, [targetId]);

  const checkStatus = async () => {
    try {
      const response = await api.get(`/matches/status/${targetId}`);
      setStatus(response.data.status);
      setMatchId(response.data.match_id);
    } catch (err) {
      console.error('Failed to check match status:', err);
    }
  };

  const handleConnect = async () => {
    setLoading(true);
    try {
      await api.post(`/matches/request/${targetId}`);
      setStatus('pending_sent');
      onStatusChange?.('pending_sent');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to send request');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    setLoading(true);
    try {
      await api.post(`/matches/${matchId}/respond`, { action: 'accept' });
      setStatus('accepted');
      onStatusChange?.('accepted');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to accept');
    } finally {
      setLoading(false);
    }
  };

  const handleDeny = async () => {
    setLoading(true);
    try {
      await api.post(`/matches/${matchId}/respond`, { action: 'deny' });
      setStatus('denied');
      onStatusChange?.('denied');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to deny');
    } finally {
      setLoading(false);
    }
  };

  const handleUnmatch = async () => {
    if (!confirm('Are you sure you want to unmatch?')) return;
    setLoading(true);
    try {
      await api.post(`/matches/${matchId}/unmatch`);
      setStatus('none');
      onStatusChange?.('none');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to unmatch');
    } finally {
      setLoading(false);
    }
  };

  // Render based on status
  if (status === 'accepted') {
    return (
      <div className="flex items-center gap-2">
        <span className="text-green-600 font-medium">✓ Connected</span>
        <button 
          onClick={handleUnmatch}
          disabled={loading}
          className="text-xs text-red-500 hover:text-red-700 underline"
        >
          {loading ? '...' : 'Unmatch'}
        </button>
      </div>
    );
  }

  if (status === 'pending_sent') {
    return (
      <span className="text-amber-600 font-medium">⏳ Request Sent</span>
    );
  }

  if (status === 'pending_received') {
    return (
      <div className="flex items-center gap-2">
        <span className="text-amber-600 font-medium">Wants to connect</span>
        <button 
          onClick={handleAccept}
          disabled={loading}
          className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
        >
          {loading ? '...' : 'Accept'}
        </button>
        <button 
          onClick={handleDeny}
          disabled={loading}
          className="px-3 py-1 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 disabled:opacity-50"
        >
          {loading ? '...' : 'Deny'}
        </button>
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <button 
        onClick={handleConnect}
        disabled={loading}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
      >
        {loading ? '...' : 'Connect? (Retry)'}
      </button>
    );
  }

  // status === 'none'
  return (
    <button 
      onClick={handleConnect}
      disabled={loading}
      className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 font-medium"
    >
      {loading ? '...' : 'Connect?'}
    </button>
  );
}
