import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Eye, EyeOff, ArrowRight, MessageSquare } from 'lucide-react';

export function AdminLogin({ onAdminLogin, onGoToChat }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passkey, setPasskey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasskey, setShowPasskey] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password || !passkey.trim()) return;
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          passkey: passkey.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to authenticate as developer');
        setLoading(false);
        return;
      }

      onAdminLogin({
        user: data.user,
        token: data.token
      });
    } catch (err) {
      setError('Could not connect to server. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 h-dvh min-h-dvh z-50 bg-[#0c1317] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="absolute top-0 left-0 right-0 h-44 bg-gradient-to-b from-purple-800/80 to-[#0c1317] -z-10" />

      <div className="bg-[#111b21] border border-purple-500/30 rounded-2xl shadow-2xl p-6 sm:p-8 w-full max-w-md text-[#e9edef] my-auto">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center shadow-lg mb-3 border border-purple-500/30">
            <ShieldCheck size={32} />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">K_D ROOM</h1>
          <p className="text-xs text-purple-300 font-medium tracking-wide uppercase mt-1">
            Developer & Rooms Monitoring Portal
          </p>
          <p className="text-xs text-[#8696a0] mt-1">
            Sign in with your developer credentials to inspect and monitor all rooms.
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
              Developer Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Manish"
              autoFocus
              className="w-full bg-[#202c33] border border-[#2a3942] focus:border-purple-500 rounded-xl px-4 py-2.5 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8696a0] mb-1.5 uppercase tracking-wider">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your account password"
                className="w-full bg-[#202c33] border border-[#2a3942] focus:border-purple-500 rounded-xl px-4 py-2.5 pr-11 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0] hover:text-[#e9edef] p-1"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8696a0] mb-1.5 uppercase tracking-wider">
              Master Developer Passkey
            </label>
            <div className="relative">
              <input
                type={showPasskey ? 'text' : 'password'}
                required
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                placeholder=""
                autoComplete="new-password"
                className="w-full bg-[#202c33] border border-[#2a3942] focus:border-purple-500 rounded-xl px-4 py-2.5 pl-10 pr-11 text-sm text-[#e9edef] focus:outline-none transition-colors font-mono"
              />
              <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8696a0]" />
              <button
                type="button"
                onClick={() => setShowPasskey(!showPasskey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0] hover:text-[#e9edef] p-1"
              >
                {showPasskey ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md text-sm mt-2"
          >
            <span>{loading ? 'Authenticating...' : 'Access Developer Console'}</span>
            {!loading && <ArrowRight size={17} />}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#202c33] flex items-center justify-between text-xs text-[#8696a0]">
          <button
            onClick={onGoToChat}
            className="flex items-center gap-1.5 text-[#00a884] hover:underline"
          >
            <MessageSquare size={14} />
            <span>Go to Standard Chat</span>
          </button>
          <span>Exclusive Developer Mode</span>
        </div>
      </div>
    </div>
  );
}
