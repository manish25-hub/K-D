import React from 'react';
import { Star, X, ChevronRight } from 'lucide-react';
import { formatTime } from '../utils/formatters';

export function StarredBar({ starredMessages, onScrollToMessage, onClose }) {
  if (!starredMessages || starredMessages.length === 0) return null;

  return (
    <div className="bg-[#1f2c34] border-b border-[#2a3942] px-4 py-2 flex items-center gap-3 z-10 shrink-0 animate-in slide-in-from-top-1 duration-150">
      <Star size={16} className="text-yellow-400 fill-yellow-400 shrink-0" />
      <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto">
        <span className="text-xs font-semibold text-[#e9edef] shrink-0">
          Starred ({starredMessages.length})
        </span>
        <span className="text-[#2a3942]">|</span>
        {starredMessages.slice(0, 3).map((msg) => (
          <button key={msg.id} onClick={() => onScrollToMessage(msg.id)}
            className="flex items-center gap-1.5 px-2 py-1 bg-[#111b21] hover:bg-[#202c33] rounded-lg transition-colors text-xs text-[#8696a0] shrink-0 max-w-[180px] group">
            <span className="truncate text-[#e9edef]">
              {msg.type === 'text' ? (msg.text?.slice(0, 30) || '...') :
                msg.type === 'image' ? '📷 Photo' :
                msg.type === 'video' ? '🎥 Video' :
                msg.type === 'audio' ? '🎤 Audio' :
                `📄 ${msg.fileName?.slice(0, 15) || 'File'}`
              }
            </span>
            <ChevronRight size={12} className="text-[#8696a0] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          </button>
        ))}
        {starredMessages.length > 3 && (
          <span className="text-[11px] text-[#8696a0] shrink-0">+{starredMessages.length - 3} more</span>
        )}
      </div>
      <button onClick={onClose}
        className="p-1 rounded-full hover:bg-[#111b21] text-[#8696a0] hover:text-[#e9edef] transition-colors shrink-0">
        <X size={16} />
      </button>
    </div>
  );
}
