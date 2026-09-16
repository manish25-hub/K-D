import React from 'react';
import { Phone, Video, Search, MoreVertical, ShieldCheck, Folder } from 'lucide-react';
import { getAvatarColor, getInitials } from '../utils/formatters';

export function ChatHeader({
  friendName,
  isFriendOnline,
  isFriendTyping,
  room,
  onToggleMediaDrawer,
  onToggleSearch
}) {
  return (
    <div className="h-16 bg-[#202c33] px-4 flex items-center justify-between border-b border-[#2a3942] z-20 shrink-0">
      {/* Friend Profile & Status */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-white text-sm shadow-sm ${getAvatarColor(
              friendName || 'Friend'
            )}`}
          >
            {getInitials(friendName || 'Friend')}
          </div>
          {isFriendOnline && (
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#00a884] border-2 border-[#202c33]" />
          )}
        </div>

        <div className="flex flex-col min-w-0">
          <span className="text-[#e9edef] font-medium text-sm truncate">
            {friendName || 'Your Friend'}
          </span>
          <span className="text-xs text-[#8696a0] truncate">
            {isFriendTyping ? (
              <span className="text-[#00a884] font-medium animate-pulse">typing...</span>
            ) : isFriendOnline ? (
              <span className="text-[#00a884]">online</span>
            ) : (
              'offline'
            )}
          </span>
        </div>
      </div>

      {/* Header Actions */}
      <div className="flex items-center gap-1 sm:gap-2 text-[#aebac1]">
        <button
          onClick={onToggleSearch}
          className="p-2 hover:bg-[#111b21]/60 hover:text-[#e9edef] rounded-full transition-colors"
          title="Search in chat"
        >
          <Search size={19} />
        </button>

        <button
          onClick={onToggleMediaDrawer}
          className="p-2 hover:bg-[#111b21]/60 hover:text-[#e9edef] rounded-full transition-colors"
          title="Shared Media & Files"
        >
          <Folder size={19} />
        </button>

        <button
          onClick={() => alert(`Room: ${room}\nShare this room link or code with your friend to connect!`)}
          className="p-2 hover:bg-[#111b21]/60 hover:text-[#e9edef] rounded-full transition-colors"
          title="Room Details"
        >
          <MoreVertical size={19} />
        </button>
      </div>
    </div>
  );
}
