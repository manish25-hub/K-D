import React, { useState } from 'react';
import {
  Hash, Plus, LogIn, Crown, Trash2, Users, Check, X,
  Share2, Copy, LogOut, ShieldCheck, DoorOpen, Bell
} from 'lucide-react';
import { getAvatarColor, getInitials } from '../utils/formatters';

export function Sidebar({
  currentUser,
  isAdmin,
  rooms = [],
  activeRoom,
  onSelectRoom,
  onCreateRoom,
  onOpenJoinModal,
  onDeleteActiveRoom,
  pendingKnocks = [],
  onApproveKnock,
  onRejectKnock,
  roomUsers = [],
  onLogout,
  onSelectChat
}) {
  const [isCopied, setIsCopied] = useState(false);

  const copyRoomInvite = () => {
    if (!activeRoom) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(activeRoom)}`;
    navigator.clipboard.writeText(url);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const currentRoomObj = rooms.find((r) => r.code === activeRoom);
  const isHostOfActiveRoom = currentRoomObj ? currentRoomObj.isHost : false;

  return (
    <aside className="w-full h-full bg-[#111b21] border-r border-[#222e35] flex flex-col shrink-0 select-none overflow-hidden">
      {/* 1. Discord-Style User Console Header */}
      <div className="h-16 bg-[#202c33] px-3.5 flex items-center justify-between border-b border-[#2a3942] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-xs shadow-sm ${getAvatarColor(currentUser)}`}>
              {getInitials(currentUser)}
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#00a884] border-2 border-[#202c33]" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-semibold text-sm text-[#e9edef] truncate">{currentUser}</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-[#00a884] font-medium tracking-wide">ONLINE</span>
              {isAdmin && (
                <span className="text-[9px] bg-purple-500/20 text-purple-300 font-bold px-1 rounded">DEV</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {activeRoom && (
            <button
              onClick={copyRoomInvite}
              className={`p-2 rounded-full transition-colors ${
                isCopied ? 'bg-[#00a884] text-white' : 'text-[#8696a0] hover:text-[#e9edef] hover:bg-[#2a3942]'
              }`}
              title="Copy Room Link / Invite"
            >
              {isCopied ? <Check size={16} /> : <Share2 size={16} />}
            </button>
          )}
          <button
            onClick={onLogout}
            className="p-2 hover:bg-red-500/20 text-[#8696a0] hover:text-red-400 rounded-full transition-colors cursor-pointer"
            title="Log Out"
          >
            <LogOut size={16} />
          </button>
          {onSelectChat && (
            <button
              onClick={onSelectChat}
              className="md:hidden p-2 text-[#8696a0] hover:text-[#e9edef] hover:bg-[#2a3942] rounded-full transition-colors cursor-pointer"
              title="Close Menu"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* 2. Workspace Actions Panel */}
      <div className="p-3 bg-[#182229] border-b border-[#222e35] flex items-center gap-2 shrink-0">
        <button
          onClick={onCreateRoom}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-[#00a884] hover:bg-[#029071] active:scale-[0.98] text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer"
          title="Create a new 6-digit room (You will be Host)"
        >
          <Plus size={15} className="stroke-[2.5]" />
          <span>Create Room</span>
        </button>

        <button
          onClick={onOpenJoinModal}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-[#202c33] hover:bg-[#2a3942] active:scale-[0.98] text-[#e9edef] border border-[#2a3942] rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer"
          title="Join a 6-digit room (Knock to Enter)"
        >
          <DoorOpen size={15} className="text-[#00a884]" />
          <span>Join Room</span>
        </button>
      </div>

      {/* 3. Real-Time Knock Requests Banner for Room Host */}
      {pendingKnocks && pendingKnocks.length > 0 && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 p-2.5 space-y-2 shrink-0 animate-in fade-in duration-200">
          <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold">
            <Bell size={14} className="animate-bounce" />
            <span>Knock Request ({pendingKnocks.length})</span>
          </div>
          {pendingKnocks.map((k) => (
            <div key={k.id} className="bg-[#111b21] p-2 rounded-lg border border-amber-500/20 text-xs flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-bold text-[#e9edef]">{k.requester}</span>
                <span className="text-[#8696a0] block text-[10px]">wants to enter #{k.roomCode}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => onApproveKnock(k.roomCode, k.requester)}
                  className="px-2 py-1 bg-[#00a884] hover:bg-[#029071] text-white text-[11px] font-bold rounded flex items-center gap-0.5 cursor-pointer"
                  title="Approve & Grant Entry"
                >
                  <Check size={12} />
                  <span>Allow</span>
                </button>
                <button
                  onClick={() => onRejectKnock(k.roomCode, k.requester)}
                  className="p-1 hover:bg-red-500/20 text-[#8696a0] hover:text-red-400 rounded cursor-pointer"
                  title="Deny"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Multi-Room Channel Navigation List */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        <div className="px-2 py-1.5 text-[10.5px] font-bold tracking-wider text-[#8696a0] uppercase flex items-center justify-between">
          <span>Your 6-Digit Rooms ({rooms.length})</span>
          <Hash size={13} />
        </div>

        {rooms.length === 0 ? (
          <div className="px-2 py-3 space-y-3">
            <div className="bg-[#182229] border border-[#222e35] rounded-xl p-3.5 space-y-2 text-left shadow-sm">
              <div className="flex items-center gap-1.5 text-[#e9edef] font-semibold text-xs">
                <Hash size={14} className="text-[#00a884]" />
                <span>About 6-Digit Rooms</span>
              </div>
              <p className="text-[11px] leading-relaxed text-[#8696a0]">
                Welcome to your Workspace! As a new member, here is how channels work:
              </p>
              <div className="space-y-1.5 text-[11px] text-[#8696a0]">
                <div className="flex items-start gap-1.5">
                  <span className="text-[#00a884] font-bold">•</span>
                  <span><strong>Create:</strong> Generates a private 6-digit channel. You are Host and approve new entries.</span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="text-[#00a884] font-bold">•</span>
                  <span><strong>Join:</strong> Enter a 6-digit numeric code to knock. The host approves you in real time.</span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="text-[#00a884] font-bold">•</span>
                  <span><strong>Isolation:</strong> You will only see messages sent after you join the room.</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={onCreateRoom}
                className="w-full py-2 px-3 bg-[#00a884] hover:bg-[#029071] active:scale-95 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
              >
                <Plus size={14} className="stroke-[2.5]" />
                <span>Create Channel</span>
              </button>
              <button
                onClick={onOpenJoinModal}
                className="w-full py-2 px-3 bg-[#202c33] hover:bg-[#2a3942] active:scale-95 text-[#e9edef] border border-[#2a3942] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <DoorOpen size={14} className="text-[#00a884]" />
                <span>Join with Code</span>
              </button>
            </div>
          </div>
        ) : (
          rooms.map((r) => {
            const isActive = r.code === activeRoom;
            return (
              <div
                key={r.id || r.code}
                onClick={() => {
                  onSelectRoom(r.code);
                  onSelectChat?.();
                }}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                  isActive
                    ? 'bg-[#202c33] text-[#e9edef] border-l-4 border-[#00a884] shadow-sm font-semibold'
                    : 'text-[#8696a0] hover:bg-[#202c33]/50 hover:text-[#e9edef]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                    isActive ? 'bg-[#00a884] text-white' : 'bg-[#182229] text-[#8696a0] group-hover:text-[#e9edef]'
                  }`}>
                    #
                  </div>
                  <div className="flex flex-col min-w-0 leading-tight">
                    <span className="text-sm font-mono tracking-wide truncate">
                      {r.code}
                    </span>
                    <span className="text-[10px] text-[#8696a0] truncate">
                      {r.name && r.name !== `Room ${r.code}` ? r.name : `${r.memberCount || 1} member${r.memberCount === 1 ? '' : 's'}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {r.isHost ? (
                    <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded">
                      <Crown size={11} />
                      <span>Host</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#8696a0] bg-[#182229] px-1.5 py-0.5 rounded">
                      Member
                    </span>
                  )}

                  {/* Host Delete Capability */}
                  {r.isHost && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteActiveRoom(r.code);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 text-[#8696a0] hover:text-red-400 rounded transition-all cursor-pointer"
                      title="Permanently Delete Room (Host Only)"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* 5. Online In Active Room Participants */}
        {activeRoom && (
          <div className="pt-4 pb-2">
            <div className="px-2 py-1 text-[10.5px] font-bold tracking-wider text-[#8696a0] uppercase flex items-center justify-between">
              <span>Online in #{activeRoom} ({roomUsers.length})</span>
              <Users size={13} />
            </div>

            <div className="space-y-0.5 mt-1 px-1">
              {roomUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-[#202c33]/40 text-xs text-[#e9edef]"
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0 ${getAvatarColor(u.name)}`}>
                    {getInitials(u.name)}
                  </div>
                  <span className="truncate flex-1 text-xs">{u.name}</span>
                  {u.name === currentUser && (
                    <span className="text-[9px] text-[#8696a0] bg-[#2a3942] px-1 py-0.2 rounded">You</span>
                  )}
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00a884]" title="Online" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 6. Footer Status */}
      <div className="p-3 bg-[#0c1317] border-t border-[#222e35] flex items-center justify-between text-[11px] text-[#8696a0] shrink-0">
        <div className="flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-[#00a884]" />
          <span>E2EE Active</span>
        </div>
        {activeRoom && (
          <span className="font-mono text-[10px] text-[#8696a0]">
            Room #{activeRoom}
          </span>
        )}
      </div>
    </aside>
  );
}
