import React, { useState } from 'react';
import {
  Users,
  Copy,
  Check,
  Edit2,
  Share2,
  ShieldCheck,
  MessageSquare,
  Image,
  FileText,
  Music,
  ExternalLink
} from 'lucide-react';
import { getAvatarColor, getInitials, formatTime } from '../utils/formatters';

export function Sidebar({
  currentUser,
  onChangeUserName,
  room,
  onChangeRoom,
  roomUsers,
  lastMessage,
  activeFriendName,
  isFriendOnline
}) {
  const [isCopied, setIsCopied] = useState(false);
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [userNameInput, setUserNameInput] = useState(currentUser);
  const [isChangingRoom, setIsChangingRoom] = useState(false);
  const [roomInput, setRoomInput] = useState(room);

  const copyRoomLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(room)}`;
    navigator.clipboard.writeText(url);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const handleSaveUserName = (e) => {
    e.preventDefault();
    if (userNameInput.trim()) {
      onChangeUserName(userNameInput.trim());
      setIsEditingUser(false);
    }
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
    if (lastMessage.type === 'image') return '📷 Photo';
    if (lastMessage.type === 'video') return '🎥 Video';
    if (lastMessage.type === 'audio') return '🎤 Voice message';
    if (lastMessage.type === 'file') return `📄 ${lastMessage.fileName || 'Document'}`;
    return lastMessage.text || '';
  };

  return (
    <aside className="w-80 md:w-96 h-full bg-[#111b21] border-r border-[#222e35] flex flex-col shrink-0 select-none">
      {/* Top Header: Current User */}
      <div className="h-16 bg-[#202c33] px-4 flex items-center justify-between border-b border-[#2a3942]">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm shadow-sm ${getAvatarColor(
              currentUser
            )}`}
          >
            {getInitials(currentUser)}
          </div>

          {isEditingUser ? (
            <form onSubmit={handleSaveUserName} className="flex items-center gap-1.5">
              <input
                type="text"
                value={userNameInput}
                onChange={(e) => setUserNameInput(e.target.value)}
                autoFocus
                className="bg-[#111b21] text-xs text-[#e9edef] px-2 py-1 rounded border border-[#00a884] focus:outline-none w-28"
              />
              <button
                type="submit"
                className="text-[#00a884] hover:text-[#029071] p-1 text-xs font-semibold"
              >
                Save
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-1.5 group cursor-pointer" onClick={() => setIsEditingUser(true)}>
              <span className="font-semibold text-sm text-[#e9edef] truncate max-w-[120px]">
                {currentUser}
              </span>
              <Edit2 size={13} className="text-[#8696a0] opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          )}
        </div>

        {/* Room Link Share button */}
        <button
          onClick={copyRoomLink}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
            isCopied
              ? 'bg-[#00a884] text-white shadow-sm'
              : 'bg-[#2a3942] text-[#e9edef] hover:bg-[#32434e]'
          }`}
          title="Copy invite link to share with your friend"
        >
          {isCopied ? <Check size={14} /> : <Share2 size={14} />}
          <span>{isCopied ? 'Link Copied!' : 'Invite'}</span>
        </button>
      </div>

      {/* Room Badge Banner */}
      <div className="bg-[#182229] px-4 py-3 border-b border-[#222e35] flex items-center justify-between text-xs text-[#8696a0]">
        <div className="flex items-center gap-2 truncate">
          <MessageSquare size={14} className="text-[#00a884] shrink-0" />
          <span className="truncate">
            Room: <strong className="text-[#e9edef] font-mono">{room}</strong>
          </span>
        </div>

        {isChangingRoom ? (
          <form onSubmit={handleSaveRoom} className="flex items-center gap-1">
            <input
              type="text"
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value)}
              className="bg-[#111b21] text-xs text-[#e9edef] px-2 py-0.5 rounded border border-[#00a884] w-20"
            />
            <button type="submit" className="text-[#00a884] font-semibold text-xs">OK</button>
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

      {/* Primary Chat Conversation Item */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-[#00a884] uppercase">
          Chats
        </div>

        <div className="flex items-center gap-3 px-4 py-3 bg-[#202c33]/70 hover:bg-[#202c33] cursor-pointer transition-colors border-l-4 border-[#00a884]">
          <div className="relative shrink-0">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white shadow-sm ${getAvatarColor(
                activeFriendName || 'Friend'
              )}`}
            >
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

            <p className="text-xs text-[#8696a0] truncate flex items-center gap-1">
              {getLastMessageSnippet()}
            </p>
          </div>
        </div>

        {/* Room Participants Section */}
        <div className="mt-4">
          <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-[#8696a0] uppercase flex items-center justify-between">
            <span>Online In Room ({roomUsers.length})</span>
            <Users size={14} />
          </div>

          <div className="space-y-0.5 px-2">
            {roomUsers.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#202c33]/40 text-xs text-[#e9edef]"
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 ${getAvatarColor(
                    u.name
                  )}`}
                >
                  {getInitials(u.name)}
                </div>
                <span className="truncate flex-1">{u.name}</span>
                {u.name === currentUser && (
                  <span className="text-[10px] text-[#8696a0] bg-[#2a3942] px-1.5 py-0.5 rounded">You</span>
                )}
                <span className="w-2 h-2 rounded-full bg-[#00a884]" title="Online" />
              </div>
            ))}
          </div>
        </div>

        {/* Quick Connection Help Card */}
        <div className="mx-3 mt-6 p-3.5 bg-[#182229] rounded-xl border border-[#222e35] text-xs space-y-2">
          <div className="flex items-center gap-2 text-[#00a884] font-medium">
            <ShieldCheck size={16} />
            <span>Private 1-on-1 Chat</span>
          </div>
          <p className="text-[#8696a0] text-[11px] leading-relaxed">
            Send the room link to your friend. Both of you will instantly connect to this room and can send images, videos, audio notes, and files without limits!
          </p>
          <button
            onClick={copyRoomLink}
            className="w-full flex items-center justify-center gap-1.5 bg-[#00a884]/20 hover:bg-[#00a884]/30 text-[#00a884] font-medium py-1.5 rounded-lg transition-colors text-xs"
          >
            <Copy size={13} />
            <span>Copy Chat Invite Link</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
