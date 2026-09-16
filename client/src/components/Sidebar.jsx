import React, { useState } from 'react';
import { Users, Copy, Check, Share2, ShieldCheck, MessageSquare, LogOut, ChevronRight } from 'lucide-react';
import { getAvatarColor, getInitials, formatTime } from '../utils/formatters';

export function Sidebar({
  currentUser,
  isAdmin,
  room,
  onChangeRoom,
  roomUsers,
  lastMessage,
  activeFriendName,
  isFriendOnline,
  onLogout,
  onSelectChat,
  onOpenAdmin
}) {
  const [isCopied, setIsCopied] = useState(false);
  const [isChangingRoom, setIsChangingRoom] = useState(false);
  const [roomInput, setRoomInput] = useState(room);

  const copyRoomLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(room)}`;
    navigator.clipboard.writeText(url);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const handleSaveRoom = (e) => {
    e.preventDefault();
    if (roomInput.trim()) {
      onChangeRoom(roomInput.trim());
      setIsChangingRoom(false);
    }
  };

  const getLastMessageSnippet = () => {
    if (!lastMessage) return 'No messages yet. Say hi!';
    if (lastMessage.isDeleted) return '🚫 This message was deleted';
    if (lastMessage.type === 'image') return '📷 Photo';
    if (lastMessage.type === 'video') return '🎥 Video';
    if (lastMessage.type === 'audio') return '🎤 Voice message';
    if (lastMessage.type === 'file') return `📄 ${lastMessage.fileName || 'Document'}`;
    return lastMessage.text || '';
  };

  return (
    <aside className="w-full md:w-80 lg:w-96 h-full bg-[#111b21] border-r border-[#222e35] flex flex-col shrink-0 select-none">
      {/* Header */}
      <div className="h-16 bg-[#202c33] px-3 sm:px-4 flex items-center justify-between border-b border-[#2a3942]">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm shadow-sm ${getAvatarColor(currentUser)}`}>
            {getInitials(currentUser)}
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm text-[#e9edef] truncate max-w-[130px]">{currentUser}</span>
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-[#00a884] font-medium tracking-wide">K_D ROOM</span>
              {isAdmin && (
                <span className="text-[9px] bg-purple-500/20 text-purple-300 font-bold px-1 rounded">DEV</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {onOpenAdmin && (
            <button
              onClick={onOpenAdmin}
              className={`p-2 rounded-full transition-colors ${
                isAdmin
                  ? 'text-purple-400 hover:bg-purple-500/20 hover:text-purple-300'
                  : 'text-[#8696a0] hover:bg-[#2a3942] hover:text-[#e9edef]'
              }`}
              title={isAdmin ? "Open Developer Console" : "Developer Access"}
            >
              <ShieldCheck size={18} />
            </button>
          )}

          <button
            onClick={copyRoomLink}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all active:scale-95 ${
              isCopied ? 'bg-[#00a884] text-white shadow-sm' : 'bg-[#2a3942] text-[#e9edef] hover:bg-[#32434e]'
            }`}
            title="Copy invite link"
          >
            {isCopied ? <Check size={14} /> : <Share2 size={14} />}
            <span>{isCopied ? 'Copied!' : 'Invite'}</span>
          </button>

          <button
            onClick={onLogout}
            className="p-2 hover:bg-red-500/20 text-[#8696a0] hover:text-red-400 rounded-full transition-colors"
            title="Log Out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>

      {/* Room Badge */}
      <div className="bg-[#182229] px-4 py-3 border-b border-[#222e35] flex items-center justify-between text-xs text-[#8696a0]">
        <div className="flex items-center gap-2 truncate">
          <MessageSquare size={14} className="text-[#00a884] shrink-0" />
          <span className="truncate">Room: <strong className="text-[#e9edef] font-mono">{room}</strong></span>
        </div>

        {isChangingRoom ? (
          <form onSubmit={handleSaveRoom} className="flex items-center gap-1">
            <input
              type="text"
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value)}
              className="bg-[#111b21] text-xs text-[#e9edef] px-2 py-0.5 rounded border border-[#00a884] w-24 focus:outline-none"
              autoFocus
            />
            <button type="submit" className="text-[#00a884] font-semibold text-xs px-1">OK</button>
          </form>
        ) : (
          <button
            onClick={() => setIsChangingRoom(true)}
            className="text-[#00a884] hover:underline text-xs"
          >
            Change
          </button>
        )}
      </div>

      {/* Chat Thread Item */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-2.5 text-[11px] font-semibold tracking-wider text-[#00a884] uppercase">
          Active Chat
        </div>

        <div
          onClick={onSelectChat}
          className="flex items-center gap-3 px-4 py-3.5 bg-[#202c33]/70 hover:bg-[#202c33] active:bg-[#202c33] cursor-pointer transition-colors border-l-4 border-[#00a884]"
        >
          <div className="relative shrink-0">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white shadow-sm ${getAvatarColor(activeFriendName || 'Friend')}`}>
              {getInitials(activeFriendName || 'Friend')}
            </div>
            {isFriendOnline && (
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#00a884] border-2 border-[#111b21]" />
            )}
          </div>

          <div className="flex-1 min-w-0 border-b border-[#222e35] pb-2">
            <div className="flex justify-between items-baseline mb-1">
              <h3 className="font-semibold text-sm text-[#e9edef] truncate">
                {activeFriendName || 'Your Friend'}
              </h3>
              {lastMessage && (
                <span className="text-[11px] text-[#8696a0] shrink-0">
                  {formatTime(lastMessage.timestamp)}
                </span>
              )}
            </div>
            <p className="text-xs text-[#8696a0] truncate flex items-center justify-between">
              <span className="truncate">{getLastMessageSnippet()}</span>
              <ChevronRight size={14} className="text-[#8696a0] md:hidden shrink-0 ml-1" />
            </p>
          </div>
        </div>

        {/* Participants Section */}
        <div className="mt-5">
          <div className="px-4 py-2 text-[11px] font-semibold tracking-wider text-[#8696a0] uppercase flex items-center justify-between">
            <span>Online In Room ({roomUsers.length})</span>
            <Users size={14} />
          </div>

          <div className="space-y-1 px-3">
            {roomUsers.map((u) => (
              <div
                key={u.id}
                onClick={onSelectChat}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#202c33]/40 active:bg-[#202c33]/60 cursor-pointer text-xs text-[#e9edef]"
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 ${getAvatarColor(u.name)}`}>
                  {getInitials(u.name)}
                </div>
                <span className="truncate flex-1 font-medium">{u.name}</span>
                {u.name === currentUser && (
                  <span className="text-[10px] text-[#8696a0] bg-[#2a3942] px-1.5 py-0.5 rounded">You</span>
                )}
                <span className="w-2 h-2 rounded-full bg-[#00a884]" title="Online" />
              </div>
            ))}
          </div>
        </div>

        {/* Help Card */}
        <div className="mx-3 mt-6 p-4 bg-[#182229] rounded-xl border border-[#222e35] text-xs space-y-2">
          <div className="flex items-center gap-2 text-[#00a884] font-medium">
            <ShieldCheck size={16} />
            <span>K_D ROOM - Private Chat</span>
          </div>
          <p className="text-[#8696a0] text-[11px] leading-relaxed">
            Send the room link to your friend to connect instantly. Text, voice notes, photos, and files are shared in real time.
          </p>
          <button
            onClick={copyRoomLink}
            className="w-full flex items-center justify-center gap-1.5 bg-[#00a884]/20 hover:bg-[#00a884]/30 text-[#00a884] font-medium py-2 rounded-lg transition-colors text-xs active:scale-[0.99]"
          >
            <Copy size={13} />
            <span>Copy Chat Invite Link</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
