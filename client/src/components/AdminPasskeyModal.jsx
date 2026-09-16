import React, { useState } from 'react';
import { ShieldAlert, X, KeyRound, ArrowRight } from 'lucide-react';

export function AdminPasskeyModal({ authToken, onSuccess, onClose }) {
  const [passkey, setPasskey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!passkey.trim()) return;
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/verify-passkey', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ passkey: passkey.trim() })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid developer passkey');
        setLoading(false);
        return;
      }

      onSuccess(data.user);
    } catch (err) {
      setError('Connection error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#111b21] border border-[#2a3942] rounded-2xl shadow-2xl p-6 w-full max-w-sm text-[#e9edef] relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-[#202c33] text-[#8696a0] hover:text-[#e9edef] transition-colors"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-12 h-12 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center mb-3">
            <ShieldAlert size={24} />
          </div>
          <h2 className="text-lg font-bold">Developer Access</h2>
          <p className="text-xs text-[#8696a0] mt-1 leading-relaxed">
            Enter the developer passkey to access the K_D ROOM Admin Console.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/15 border border-red-500/30 text-red-400 text-xs px-3.5 py-2 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#8696a0] mb-1.5 uppercase tracking-wider">
              Developer Passkey
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                placeholder="Enter master passkey"
                autoFocus
                className="w-full bg-[#202c33] border border-[#2a3942] focus:border-purple-500 rounded-xl px-4 py-2.5 pl-10 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none transition-colors"
              />
              <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8696a0]" />
            </div>
            <p className="text-[11px] text-[#8696a0] mt-1.5">
              Default: <code className="bg-[#202c33] px-1.5 py-0.5 rounded text-purple-300">kd_dev_admin_2026</code>
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md text-sm"
          >
            <span>{loading ? 'Verifying...' : 'Unlock Developer Console'}</span>
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>
      </div>
    </div>
  );
}
