import React, { useState } from 'react';
import { MessageSquare, ArrowRight, Shield, Eye, EyeOff, CheckCircle2 } from 'lucide-react';

export function AuthModal({ initialRoom, onAuth }) {
  const [tab, setTab] = useState('login'); // 'login' | 'signup'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [room, setRoom] = useState(initialRoom || 'friends-chat');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      if (tab === 'signup') {
        // Sign up: Only username and password, no room code
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.trim(), password })
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || 'Registration failed');
          setLoading(false);
          return;
        }

        // Switch to login tab and inform user to sign in
        setSuccessMessage('Account created successfully! Please sign in with your password and room code.');
        setTab('login');
        setPassword('');
        setLoading(false);
      } else {
        // Log in: Requires username, password, and room code
        if (!room.trim()) {
          setError('Please enter a room code');
          setLoading(false);
          return;
        }

        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.trim(), password })
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || 'Invalid credentials');
          setLoading(false);
          return;
        }

        onAuth({
          user: data.user,
          token: data.token,
          room: (room.trim() || 'friends-chat').toLowerCase().replace(/\s+/g, '-')
        });
      }
    } catch (err) {
      setError('Could not connect to server. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 h-dvh min-h-dvh z-50 bg-[#0c1317] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="absolute top-0 left-0 right-0 h-40 sm:h-44 bg-[#00a884] -z-10" />

      <div className="bg-[#111b21] border border-[#202c33] rounded-2xl shadow-2xl p-5 sm:p-8 w-full max-w-md text-[#e9edef] my-auto">
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#00a884] text-white flex items-center justify-center shadow-lg mb-2.5">
            <MessageSquare size={26} />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">K_D ROOM</h1>
          <p className="text-xs text-[#8696a0] mt-1">Private chat & file sharing room</p>
        </div>

        {/* Tabs */}
        <div className="flex mb-4 border-b border-[#2a3942]">
          <button
            onClick={() => { setTab('login'); setError(''); setSuccessMessage(''); }}
            className={`flex-1 py-2.5 text-sm font-semibold transition-colors border-b-2 ${
              tab === 'login' ? 'border-[#00a884] text-[#00a884]' : 'border-transparent text-[#8696a0] hover:text-[#e9edef]'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setTab('signup'); setError(''); setSuccessMessage(''); }}
            className={`flex-1 py-2.5 text-sm font-semibold transition-colors border-b-2 ${
              tab === 'signup' ? 'border-[#00a884] text-[#00a884]' : 'border-transparent text-[#8696a0] hover:text-[#e9edef]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {successMessage && (
          <div className="bg-[#00a884]/15 border border-[#00a884]/30 text-[#00a884] text-xs px-3.5 py-2.5 rounded-lg mb-4 flex items-start gap-2">
            <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div className="bg-red-500/15 border border-red-500/30 text-red-400 text-xs px-3.5 py-2 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#8696a0] mb-1.5 uppercase tracking-wider">Username</label>
            <input
              type="text" required value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Manish" autoFocus
              className="w-full bg-[#202c33] border border-[#2a3942] focus:border-[#00a884] rounded-xl px-4 py-2.5 text-base sm:text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8696a0] mb-1.5 uppercase tracking-wider">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'} required value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === 'signup' ? 'Create a password (min 4 chars)' : 'Enter your password'}
                className="w-full bg-[#202c33] border border-[#2a3942] focus:border-[#00a884] rounded-xl px-4 py-2.5 pr-11 text-base sm:text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none transition-colors"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0] hover:text-[#e9edef] p-1">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Room Code ONLY on Sign In tab */}
          {tab === 'login' && (
            <div className="animate-in fade-in duration-150">
              <label className="block text-xs font-semibold text-[#8696a0] mb-1.5 uppercase tracking-wider">Room Code</label>
              <input
                type="text" required value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g. friends-chat"
                className="w-full bg-[#202c33] border border-[#2a3942] focus:border-[#00a884] rounded-xl px-4 py-2.5 text-base sm:text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none transition-colors font-mono"
              />
              <p className="text-[11px] text-[#8696a0] mt-1">Enter the room code you and your friend want to join.</p>
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full bg-[#00a884] hover:bg-[#029071] disabled:opacity-60 text-white font-semibold py-2.5 sm:py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md text-sm mt-3">
            <span>{loading ? 'Please wait...' : tab === 'login' ? 'Sign In & Enter Room' : 'Create Account'}</span>
            {!loading && <ArrowRight size={17} />}
          </button>
        </form>

        <div className="mt-5 pt-3.5 border-t border-[#202c33] flex items-center justify-center gap-2 text-[11px] text-[#8696a0]">
          <Shield size={14} className="text-[#00a884]" />
          <span>K_D ROOM • Secure & Private 1-on-1 Chat</span>
        </div>
      </div>
    </div>
  );
}
