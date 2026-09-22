import React, { useState } from 'react';
import { DoorOpen, ArrowRight, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

export function JoinRoomModal({ isOpen, onClose, onKnock, authToken }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [knockPending, setKnockPending] = useState(false);
  const [pendingMessage, setPendingMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setError('Please enter a valid 6-digit numeric room code.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/rooms/knock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ roomCode: cleanCode })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to request room entry.');
        setLoading(false);
        return;
      }

      if (data.status === 'approved') {
        // Direct entry granted
        onKnock({ roomCode: cleanCode, status: 'approved' });
        onClose();
      } else {
        // Knock recorded and sent to host
        setKnockPending(true);
        setPendingMessage(data.message || 'Knock request sent to host! Waiting for approval...');
        onKnock({ roomCode: cleanCode, status: 'pending' });
      }
    } catch (err) {
      setError('Could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    setCode(val);
    if (error) setError('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#111b21] border border-[#202c33] rounded-2xl w-full max-w-sm text-[#e9edef] p-5 shadow-2xl relative animate-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#8696a0] hover:text-[#e9edef] p-1 rounded-full hover:bg-[#202c33] transition-colors"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-[#00a884]/20 text-[#00a884] flex items-center justify-center">
            <DoorOpen size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold">Join 6-Digit Room</h2>
            <p className="text-xs text-[#8696a0]">Knock to enter private channel</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-2.5 bg-red-500/15 border border-red-500/30 rounded-lg text-red-400 text-xs flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {knockPending ? (
          <div className="py-4 space-y-3 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto animate-pulse">
              <DoorOpen size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-[#e9edef]">Waiting for Approval</h3>
              <p className="text-xs text-[#8696a0] px-4 leading-relaxed">
                {pendingMessage}
              </p>
            </div>
            <div className="pt-2">
              <button
                onClick={onClose}
                className="w-full py-2 bg-[#202c33] hover:bg-[#2a3942] text-xs font-semibold rounded-lg text-[#e9edef] transition-colors"
              >
                Close & Wait
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#8696a0] mb-2 uppercase tracking-wider text-center">
                Enter 6-Digit Room Code
              </label>
              <input
                type="text"
                value={code}
                onChange={handleChange}
                placeholder="123456"
                autoFocus
                maxLength={6}
                className="w-full bg-[#202c33] border border-[#2a3942] focus:border-[#00a884] rounded-xl py-3 px-4 text-center font-mono text-2xl tracking-[0.35em] text-[#e9edef] placeholder-[#8696a0]/40 focus:outline-none transition-colors"
              />
              <p className="text-[11px] text-[#8696a0] text-center mt-2">
                Ask the room host for their 6-digit room code.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-[#202c33] hover:bg-[#2a3942] rounded-xl text-xs font-semibold text-[#8696a0] hover:text-[#e9edef] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="flex-1 py-2.5 bg-[#00a884] hover:bg-[#029071] disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Knocking...</span>
                  </>
                ) : (
                  <>
                    <span>Knock to Enter</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
