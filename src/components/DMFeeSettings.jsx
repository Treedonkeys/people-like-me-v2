import { useState, useEffect } from 'react';
import { api } from '../services/api';

export function DMFeeSettings({ profile, onUpdate }) {
  const [enabled, setEnabled] = useState(profile?.dm_fee_enabled ?? true);
  const [freeMessages, setFreeMessages] = useState(profile?.dm_fee_start_after ?? 1);
  const [feeCents, setFeeCents] = useState(profile?.dm_fee_cents ?? 100);
  const [saving, setSaving] = useState(false);

  const feeDollars = (feeCents / 100).toFixed(2);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch('/profiles/me', {
        dm_fee_enabled: enabled,
        dm_fee_start_after: freeMessages,
        dm_fee_cents: feeCents
      });
      onUpdate?.();
      alert('Settings saved!');
    } catch (err) {
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg border shadow-sm">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        💰 DM Fee Settings
      </h3>
      
      <div className="space-y-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="w-5 h-5"
          />
          <span className="text-gray-700">
            Enable DM fees (matched users always message free)
          </span>
        </label>

        {enabled && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Free messages before charging
              </label>
              <select
                value={freeMessages}
                onChange={(e) => setFreeMessages(Number(e.target.value))}
                className="w-full px-3 py-2 border rounded"
              >
                <option value={0}>0 (charge immediately)</option>
                <option value={1}>1 (charge 2nd message)</option>
                <option value={3}>3 (charge 4th message)</option>
                <option value={5}>5 (charge 6th message)</option>
                <option value={10}>10 (charge 11th message)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fee per message: <span className="text-lg font-bold text-green-600">${feeDollars}</span>
              </label>
              <input
                type="range"
                min="0"
                max="10000"
                step="100"
                value={feeCents}
                onChange={(e) => setFeeCents(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Free</span>
                <span>$50</span>
                <span>$100</span>
              </div>
            </div>
          </>
        )}

        <div className="pt-4 border-t">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500 mt-4">
        💡 Tip: Setting a higher fee filters out casual messages. 
        Matched connections can always message you for free.
      </p>
    </div>
  );
}
