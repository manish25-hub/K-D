import React, { useState } from 'react';
import { ShieldCheck, Key, Eye, EyeOff, Lock, AlertCircle, Sparkles } from 'lucide-react';
import { deriveRoomKey } from '../utils/crypto';

export function RoomKeyModal({ room, currentFingerprint, onSetKey, onClose, isOptional = false }) {
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [error, setError] = useState('');
  const [isDeriving, setIsDeriving] = useState(false);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const cleanKey = passphrase.trim();
    if (!cleanKey) {
      setError('Please enter a room encryption key or passphrase');
      return;
    }

    try {
      setIsDeriving(true);
      setError('');
      const { cryptoKey, fingerprint } = await deriveRoomKey(cleanKey, room);
      onSetKey({ cryptoKey, fingerprint });
      if (onClose) onClose();
    } catch (err) {
      console.error('[E2EE] Key derivation error:', err);
      setError('Failed to initialize encryption key. Please try another passphrase.');
    } finally {
      setIsDeriving(false);
    }
  };

  const handleUseRoomCode = () => {
    setPassphrase(room || 'friends-chat');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#1f2c34] border border-[#2a3942] rounded-2xl w-full max-w-md p-6 shadow-2xl relative text-[#e9edef] overflow-hidden">
        {/* Glow Header Accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#00a884] via-emerald-400 to-cyan-500" />

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-[#00a884]/20 border border-[#00a884]/40 flex items-center justify-center text-[#00a884] shrink-0">
            <Lock size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold flex items-center gap-1.5">
              Room Encryption Key
              <span className="text-[10px] bg-[#00a884]/20 text-[#00a884] font-semibold px-2 py-0.5 rounded-full border border-[#00a884]/30">
                AES-GCM 256
              </span>
            </h3>
            <p className="text-xs text-[#8696a0]">
              End-to-End Encryption for <span className="text-[#e9edef] font-semibold">#{room}</span>
            </p>
          </div>
        </div>

        <p className="text-xs text-[#8696a0] leading-relaxed mb-5 bg-[#111b21]/60 p-3 rounded-xl border border-[#2a3942]/60">
          🔒 Messages in this room are encrypted and decrypted directly in your browser.
          This key is held <span className="text-emerald-400 font-medium">strictly in temporary React memory</span> and is <span className="text-rose-400 font-medium">never saved to disk, cookies, or sent to the server</span>.
        </p>

        {currentFingerprint && (
          <div className="mb-4 text-[11px] text-[#8696a0] flex items-center justify-between bg-[#111b21] px-3 py-2 rounded-lg border border-[#2a3942]/40">
            <span>Active Key Fingerprint:</span>
            <span className="font-mono text-emerald-400 font-bold tracking-wider">{currentFingerprint}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-500/15 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#8696a0] uppercase tracking-wider mb-1.5">
              Passphrase / Secret Key
            </label>
            <div className="relative">
              <input
                type={showPassphrase ? 'text' : 'password'}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Enter secret room passphrase"
                autoFocus
                className="w-full bg-[#111b21] border border-[#2a3942] rounded-xl px-4 py-3 text-sm text-[#e9edef] placeholder-[#8696a0]/50 focus:outline-none focus:border-[#00a884] focus:ring-1 focus:ring-[#00a884] pr-10 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassphrase(!showPassphrase)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0] hover:text-[#e9edef] transition-colors p-1"
                tabIndex={-1}
              >
                {showPassphrase ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleUseRoomCode}
              className="text-xs text-[#00a884] hover:text-[#02906f] hover:underline flex items-center gap-1 transition-colors"
            >
              <Sparkles size={13} />
              Use room name as key
            </button>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            {isOptional && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 bg-[#202c33] hover:bg-[#2a3942] text-[#8696a0] hover:text-[#e9edef] text-sm font-semibold rounded-xl transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isDeriving || !passphrase.trim()}
              className="flex-1 py-3 px-4 bg-[#00a884] hover:bg-[#02906f] active:bg-[#008069] disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
            >
              <ShieldCheck size={18} />
              {isDeriving ? 'Deriving 256-bit Key...' : 'Unlock & Decrypt Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
