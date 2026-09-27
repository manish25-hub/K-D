import React, { useState } from 'react';
import {
  Search, Folder, LogOut, ArrowLeft, Download, EyeOff,
  Hash, Crown, Trash2, Share2, Check
} from 'lucide-react';
import { getAvatarColor, getInitials } from '../utils/formatters';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function ChatHeader({
  friendName,
  isFriendOnline,
  isFriendTyping,
  room,
  isHost,
  isAdmin,
  onToggleMediaDrawer,
  onToggleSearch,
  onDeleteRoom,
  onLogout,
  onLock,
  onBack,
  onInstallClick,
  isStandalone = false
}) {
  const [isCopied, setIsCopied] = useState(false);

  const copyRoomInvite = () => {
    if (!room) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(room)}`;
    navigator.clipboard.writeText(url);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  return (
    <div className="h-16 bg-[#202c33] px-3 sm:px-4 flex items-center justify-between border-b border-[#2a3942] z-20 shrink-0 select-none">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Mobile back button to sidebar */}
        {onBack && (
          <button
            onClick={onBack}
            className="md:hidden p-2 -ml-1 text-[#aebac1] hover:text-[#e9edef] rounded-full active:bg-[#111b21] transition-colors shrink-0"
            title="Back to rooms list"
          >
            <ArrowLeft size={20} />
          </button>
        )}

        <div className="relative shrink-0">
          <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-semibold text-white text-xs sm:text-sm shadow-sm ${getAvatarColor(friendName || (room ? `Room ${room}` : 'Chat'))}`}>
            {getInitials(friendName || (room ? `Room ${room}` : 'Chat'))}
          </div>
          {isFriendOnline && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#00a884] border-2 border-[#202c33]" />}
        </div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[#e9edef] font-medium text-sm truncate">{friendName || (room ? `Room #${room}` : 'Chat')}</span>
            {room && (
              <span className="font-mono text-[11px] font-bold text-[#00a884] bg-[#111b21] px-1.5 py-0.2 rounded border border-[#2a3942] flex items-center gap-0.5">
                <Hash size={11} />
                <span>{room}</span>
              </span>
            )}
            {isHost && (
              <span className="hidden sm:flex items-center gap-0.5 text-[10px] font-bold text-amber-400 bg-amber-400/10 px-1 py-0.2 rounded">
                <Crown size={10} />
                <span>Host</span>
              </span>
            )}
          </div>
          <span className="text-[11px] sm:text-xs text-[#8696a0] truncate">
            {isFriendTyping ? <span className="text-[#00a884] font-medium animate-pulse">typing...</span> :
             isFriendOnline ? <span className="text-[#00a884]">online</span> : 'offline'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-0.5 sm:gap-1.5 text-[#aebac1] shrink-0 flex-nowrap">
        {room && (
          <button
            onClick={copyRoomInvite}
            className={`p-2 rounded-full transition-colors ${
              isCopied ? 'bg-[#00a884] text-white' : 'hover:bg-[#111b21]/60 hover:text-[#e9edef]'
            }`}
            title="Copy Invite Link"
          >
            {isCopied ? <Check size={18} /> : <Share2 size={18} />}
          </button>
        )}

        {isHost && onDeleteRoom && (
          <button
            onClick={() => onDeleteRoom(room)}
            className="p-2 hover:bg-red-500/20 text-[#8696a0] hover:text-red-400 rounded-full transition-colors cursor-pointer"
            title="Delete Room (Host Action)"
          >
            <Trash2 size={18} />
          </button>
        )}

        {!isStandalone && onInstallClick && (
          <button
            onClick={onInstallClick}
            className="flex-none shrink-0 p-1.5 sm:p-2 hover:bg-[#111b21]/60 text-[#aebac1] hover:text-[#00a884] rounded-full transition-colors relative group cursor-pointer"
            title="Download / Add to Desktop & Mobile Home Screen"
          >
            <Download size={18} className="stroke-[2.5]" />
          </button>
        )}
        <button onClick={onToggleSearch} className="p-2 hover:bg-[#111b21]/60 hover:text-[#e9edef] rounded-full transition-colors" title="Search in chat">
          <Search size={18} />
        </button>
        <button onClick={onToggleMediaDrawer} className="p-2 hover:bg-[#111b21]/60 hover:text-[#e9edef] rounded-full transition-colors" title="Shared Media">
          <Folder size={18} />
        </button>
        {onLock && (
          <button onClick={onLock} className="p-2 hover:bg-[#111b21]/60 hover:text-rose-400 rounded-full transition-colors" title="Disguise as K-Drama Portal">
            <EyeOff size={18} />
          </button>
        )}
        <button onClick={onLogout} className="p-2 hover:bg-red-500/20 hover:text-red-400 rounded-full transition-colors" title="Log Out">
          <LogOut size={18} />
        </button>
      </div>
    </div>
  );
}
