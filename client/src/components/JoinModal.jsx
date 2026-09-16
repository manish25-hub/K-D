import React, { useState } from 'react';
import { MessageSquare, ArrowRight, Shield } from 'lucide-react';

export function JoinModal({ initialRoom, onJoin }) {
  const [name, setName] = useState('');
  const [room, setRoom] = useState(initialRoom || 'friends-chat');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onJoin({
      name: name.trim(),
      room: (room.trim() || 'friends-chat').toLowerCase().replace(/\s+/g, '-')
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0c1317] flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 right-0 h-44 bg-[#00a884] -z-10" />

      <div className="bg-[#111b21] border border-[#202c33] rounded-2xl shadow-2xl p-6 sm:p-8 w-full max-w-md text-[#e9edef] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-full bg-[#00a884] text-white flex items-center justify-center shadow-lg mb-3">
            <MessageSquare size={28} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">WhatsApp Web Chat</h1>
          <p className="text-xs text-[#8696a0] mt-1">
            Real-time chat & full-fidelity file sharing with your friend
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#8696a0] mb-1.5 uppercase tracking-wider">
              Your Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex"
              autoFocus
              className="w-full bg-[#202c33] border border-[#2a3942] focus:border-[#00a884] rounded-xl px-4 py-2.5 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8696a0] mb-1.5 uppercase tracking-wider">
              Chat Room Code / Name
            </label>
            <input
              type="text"
              required
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. friends-chat"
              className="w-full bg-[#202c33] border border-[#2a3942] focus:border-[#00a884] rounded-xl px-4 py-2.5 text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none transition-colors font-mono"
            />
            <p className="text-[11px] text-[#8696a0] mt-1">
              Share this room code with your friend to talk in the same room.
            </p>
          </div>

          <button
            type="submit"
            className="w-full bg-[#00a884] hover:bg-[#029071] text-white font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md text-sm mt-2"
          >
            <span>Start Chatting</span>
            <ArrowRight size={17} />
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#202c33] flex items-center justify-center gap-2 text-[11px] text-[#8696a0]">
          <Shield size={14} className="text-[#00a884]" />
          <span>Instant direct connection • Photos, Audio & Files supported</span>
        </div>
      </div>
    </div>
  );
}
