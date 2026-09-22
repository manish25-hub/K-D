import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, X, RefreshCw, MessageSquare, Users,
  HardDrive, Eye, LogIn, Trash2, Search, ArrowLeft,
  FileText, Image as ImageIcon, Music, Film, CheckCircle,
  Database, AlertTriangle
} from 'lucide-react';
import { formatTime, formatFileSize } from '../utils/formatters';

export function AdminDashboard({ authToken, onClose, onJoinRoom }) {
  const [activeTab, setActiveTab] = useState('rooms'); // 'rooms' | 'users'
  const [stats, setStats] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Storage Cleanup states
  const [clearingOld, setClearingOld] = useState(false);
  const [cleanupStatus, setCleanupStatus] = useState(null);
  const [retentionDays, setRetentionDays] = useState(30);

  // Selected room for inspection
  const [inspectedRoom, setInspectedRoom] = useState(null);
  const [roomMessages, setRoomMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const headers = { 'Authorization': `Bearer ${authToken}` };
      const [statsRes, roomsRes, usersRes] = await Promise.all([
        fetch('/api/admin/stats', { headers }),
        fetch('/api/admin/rooms', { headers }),
        fetch('/api/admin/users', { headers })
      ]);

      const [statsData, roomsData, usersData] = await Promise.all([
        statsRes.json(),
        roomsRes.json(),
        usersRes.json()
      ]);

      if (statsData.success) setStats(statsData.stats);
      if (roomsData.success) setRooms(roomsData.rooms || []);
      if (usersData.success) setUsers(usersData.users || []);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [authToken]);

  const handleInspectRoom = async (roomName) => {
    setInspectedRoom(roomName);
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/admin/rooms/${encodeURIComponent(roomName)}/messages`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (data.success) {
        setRoomMessages(data.messages || []);
      }
    } catch (err) {
      console.error('Failed to load room messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleDeleteRoom = async (roomName) => {
    if (!window.confirm(`Are you sure you want to permanently delete room "${roomName}" and all of its messages?`)) return;

    try {
      const res = await fetch(`/api/admin/rooms/${encodeURIComponent(roomName)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRooms(prev => prev.filter(r => r.room !== roomName));
        if (inspectedRoom === roomName) {
          setInspectedRoom(null);
          setRoomMessages([]);
        }
        setCleanupStatus({
          type: 'success',
          message: data.message || `Room "${roomName}" was deleted.`
        });
        fetchAdminData();
      } else {
        alert(data.error || 'Failed to delete room.');
      }
    } catch (err) {
      console.error('Failed to delete room:', err);
      alert('Network error while deleting room.');
    }
  };

  const handleClearOldMessages = async (daysOverride) => {
    const targetDays = daysOverride !== undefined ? Number(daysOverride) : Number(retentionDays);
    const scopeLabel = targetDays === 0
      ? 'ALL messages across all chats'
      : targetDays === 1
        ? 'messages older than 24 hours'
        : `messages older than ${targetDays} days`;

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${scopeLabel}? This will remove them from the database and all active chat screens.`
    );
    if (!confirmed) return;

    setClearingOld(true);
    setCleanupStatus(null);
    try {
      const res = await fetch('/api/admin/clear-old-messages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ days: targetDays })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.deletedCount === 0 && targetDays > 0) {
          setCleanupStatus({
            type: 'info',
            message: `No messages older than ${targetDays} day(s) were found (all ${stats?.totalMessages || 0} messages are newer). To delete recent chat messages, choose "Older than 24 Hours" or "All Messages (Wipe Everything)".`
          });
        } else {
          setCleanupStatus({
            type: 'success',
            message: data.message || `Successfully cleared ${data.deletedCount} message(s).`
          });
        }
        fetchAdminData();
      } else {
        setCleanupStatus({
          type: 'error',
          message: data.error || 'Failed to clear old messages'
        });
      }
    } catch (err) {
      console.error('Failed to clear old messages:', err);
      setCleanupStatus({
        type: 'error',
        message: 'Network error while attempting to clear old messages.'
      });
    } finally {
      setClearingOld(false);
    }
  };

  const handleDeleteUser = async (userId, username) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete user "${username}"? This will drop their account record, clear active sessions, remove their messages, and disconnect them from the application.`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers(prev => prev.filter(u => u.id !== userId));
        setCleanupStatus({
          type: 'success',
          message: data.message || `User "${username}" was permanently deleted.`
        });
        fetchAdminData();
      } else {
        alert(data.error || 'Failed to delete user.');
      }
    } catch (err) {
      console.error('Failed to delete user:', err);
      alert('Network error while deleting user.');
    }
  };

  const filteredRooms = rooms.filter((r) =>
    r.room.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUsers = users.filter((u) =>
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 h-dvh min-h-dvh z-50 bg-[#0c1317] flex flex-col text-[#e9edef] overflow-hidden select-none animate-in fade-in duration-150">
      {/* Top Navbar */}
      <header className="h-16 bg-[#111b21] border-b border-[#202c33] px-4 sm:px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
            <ShieldCheck size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-sm sm:text-base">K_D ROOM</h1>
              <span className="text-[10px] bg-purple-600/30 text-purple-300 font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Developer Console
              </span>
            </div>
            <p className="text-xs text-[#8696a0]">Inspect rooms, messages, users, and storage</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchAdminData}
            disabled={loading}
            className="p-2 hover:bg-[#202c33] active:bg-[#202c33] text-[#8696a0] hover:text-[#e9edef] rounded-lg transition-colors"
            title="Refresh data"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#202c33] hover:bg-[#2a3942] text-[#e9edef] rounded-lg text-xs font-medium transition-colors"
          >
            <X size={16} />
            <span>Close Console</span>
          </button>
        </div>
      </header>

      {/* Main Content Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Metric Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-[#111b21] border border-[#202c33] rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-[#00a884]/15 text-[#00a884] flex items-center justify-center shrink-0">
                <MessageSquare size={22} />
              </div>
              <div>
                <p className="text-xs text-[#8696a0] font-medium">Total Rooms</p>
                <p className="text-xl font-bold mt-0.5">{stats.totalRooms}</p>
              </div>
            </div>

            <div className="bg-[#111b21] border border-[#202c33] rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
                <Users size={22} />
              </div>
              <div>
                <p className="text-xs text-[#8696a0] font-medium">Registered Users</p>
                <p className="text-xl font-bold mt-0.5">{stats.totalUsers}</p>
              </div>
            </div>

            <div className="bg-[#111b21] border border-[#202c33] rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                <MessageSquare size={22} />
              </div>
              <div>
                <p className="text-xs text-[#8696a0] font-medium">Total Messages</p>
                <p className="text-xl font-bold mt-0.5">{stats.totalMessages}</p>
              </div>
            </div>

            <div className="bg-[#111b21] border border-[#202c33] rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                <HardDrive size={22} />
              </div>
              <div>
                <p className="text-xs text-[#8696a0] font-medium">Uploads Storage</p>
                <p className="text-xl font-bold mt-0.5">{stats.formattedStorage || '0 B'}</p>
              </div>
            </div>
          </div>
        )}

        {/* Prominent Storage Management Section */}
        <div className="bg-[#111b21] border border-[#202c33] rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#202c33] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                <Database size={20} />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#e9edef] flex items-center gap-2">
                  Storage Management
                  <span className="text-[10px] bg-[#00a884]/20 text-[#00a884] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00a884] animate-pulse"></span>
                    ONLINE
                  </span>
                </h2>
                <p className="text-xs text-[#8696a0]">
                  Database: <span className="text-purple-300 font-mono font-medium">{stats?.databaseType || 'PostgreSQL (Neon.tech)'}</span> • Uploads stored strictly on server disk
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Scope selector */}
              <div className="flex items-center gap-1 bg-[#182229] border border-[#202c33] p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setRetentionDays(30)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                    retentionDays === 30
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-[#8696a0] hover:text-[#e9edef]'
                  }`}
                  title="Messages older than 30 days"
                >
                  &gt; 30 Days
                </button>
                <button
                  type="button"
                  onClick={() => setRetentionDays(7)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                    retentionDays === 7
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-[#8696a0] hover:text-[#e9edef]'
                  }`}
                  title="Messages older than 7 days"
                >
                  &gt; 7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setRetentionDays(1)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                    retentionDays === 1
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-[#8696a0] hover:text-[#e9edef]'
                  }`}
                  title="Messages older than 24 hours"
                >
                  &gt; 24h
                </button>
                <button
                  type="button"
                  onClick={() => setRetentionDays(0)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                    retentionDays === 0
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'text-[#8696a0] hover:text-red-400'
                  }`}
                  title="Delete all messages across all rooms"
                >
                  Wipe All
                </button>
              </div>

              <button
                onClick={() => handleClearOldMessages(retentionDays)}
                disabled={clearingOld}
                className={`flex items-center gap-2 px-4 py-2 border rounded-xl text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm active:scale-95 ${
                  retentionDays === 0
                    ? 'bg-red-500/20 hover:bg-red-500/30 border-red-500/40 text-red-300 hover:text-red-200'
                    : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300 hover:text-amber-200'
                }`}
                title="Execute cleanup for selected retention period"
              >
                <Trash2 size={15} className={clearingOld ? 'animate-spin' : ''} />
                <span>
                  {clearingOld
                    ? 'Purging History...'
                    : retentionDays === 0
                      ? 'Clear All Chats (Wipe Everything)'
                      : retentionDays === 1
                        ? 'Clear Chats Older Than 24h'
                        : retentionDays === 7
                          ? 'Clear Chats Older Than 7 Days'
                          : 'Clear Chats Older Than 30 Days'}
                </span>
              </button>
            </div>
          </div>

          {/* Cleanup Status Banner */}
          {cleanupStatus && (
            <div
              className={`p-3 rounded-xl text-xs flex items-center justify-between gap-2 animate-in fade-in duration-200 ${
                cleanupStatus.type === 'success'
                  ? 'bg-[#00a884]/15 border border-[#00a884]/30 text-[#00a884]'
                  : cleanupStatus.type === 'info'
                    ? 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                    : 'bg-red-500/15 border border-red-500/30 text-red-400'
              }`}
            >
              <div className="flex items-center gap-2">
                {cleanupStatus.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                <span>{cleanupStatus.message}</span>
              </div>
              <button
                onClick={() => setCleanupStatus(null)}
                className="p-1 hover:bg-black/20 rounded text-xs"
              >
                ✕
              </button>
            </div>
          )}

          {/* Metrics grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#8696a0]">
            <div className="bg-[#182229] p-3 rounded-xl border border-[#202c33] flex items-center justify-between">
              <span>App Status</span>
              <span className="text-[#00a884] font-semibold font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#00a884]"></span>
                24/7 Cloud Ready
              </span>
            </div>
            <div className="bg-[#182229] p-3 rounded-xl border border-[#202c33] flex items-center justify-between">
              <span>Server Disk Uploads</span>
              <span className="text-[#e9edef] font-semibold font-mono">{stats?.formattedStorage || '0 B'}</span>
            </div>
            <div className="bg-[#182229] p-3 rounded-xl border border-[#202c33] flex items-center justify-between">
              <span>Database Retention</span>
              <span className="text-purple-300 font-semibold font-mono">30-Day Policy Available</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation & Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-[#202c33] pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setActiveTab('rooms'); setInspectedRoom(null); }}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'rooms'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-[#111b21] text-[#8696a0] hover:text-[#e9edef]'
              }`}
            >
              Rooms Explorer ({rooms.length})
            </button>
            <button
              onClick={() => { setActiveTab('users'); setInspectedRoom(null); }}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'users'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-[#111b21] text-[#8696a0] hover:text-[#e9edef]'
              }`}
            >
              Registered Users ({users.length})
            </button>
          </div>

          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              className="bg-[#111b21] border border-[#202c33] rounded-xl pl-9 pr-4 py-2 text-xs text-[#e9edef] placeholder-[#8696a0] focus:outline-none focus:border-purple-500 w-full sm:w-64"
            />
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" />
          </div>
        </div>

        {/* Tab 1: Rooms Explorer View */}
        {activeTab === 'rooms' && !inspectedRoom && (
          <div className="space-y-3">
            {filteredRooms.length === 0 ? (
              <div className="p-8 text-center bg-[#111b21] rounded-2xl border border-[#202c33] text-xs text-[#8696a0]">
                No rooms found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredRooms.map((r) => (
                  <div
                    key={r.room}
                    className="bg-[#111b21] border border-[#202c33] hover:border-purple-500/50 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-sm transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-bold text-sm text-purple-300 font-mono truncate">
                          {r.room}
                        </span>
                        <span className="text-[11px] text-[#8696a0]">
                          {r.lastActive ? formatTime(r.lastActive) : 'No activity'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#8696a0]">
                        <span><strong>{r.messageCount}</strong> messages</span>
                        <span>•</span>
                        <span><strong>{r.fileCount}</strong> files</span>
                        <span>•</span>
                        <span><strong>{r.userCount}</strong> senders</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#202c33]">
                      <button
                        onClick={() => handleInspectRoom(r.room)}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 py-1.5 rounded-lg text-xs font-medium transition-colors"
                      >
                        <Eye size={14} />
                        <span>Inspect Room</span>
                      </button>

                      <button
                        onClick={() => { onJoinRoom(r.room); onClose(); }}
                        className="flex items-center justify-center gap-1 bg-[#00a884]/20 hover:bg-[#00a884]/30 text-[#00a884] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                        title="Jump in and chat"
                      >
                        <LogIn size={14} />
                        <span>Join</span>
                      </button>

                      <button
                        onClick={() => handleDeleteRoom(r.room)}
                        className="p-1.5 hover:bg-red-500/20 text-[#8696a0] hover:text-red-400 rounded-lg transition-colors"
                        title="Delete room messages"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Inspect Room Subview */}
        {activeTab === 'rooms' && inspectedRoom && (
          <div className="bg-[#111b21] border border-[#202c33] rounded-2xl overflow-hidden flex flex-col h-[650px] shadow-2xl">
            {/* Header */}
            <div className="bg-[#182229] px-4 py-3 border-b border-[#202c33] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setInspectedRoom(null)}
                  className="p-1.5 hover:bg-[#202c33] rounded-lg text-[#8696a0] hover:text-[#e9edef] transition-colors"
                >
                  <ArrowLeft size={18} />
                </button>
                <div>
                  <h3 className="font-bold text-sm text-purple-300 font-mono">
                    Room: {inspectedRoom}
                  </h3>
                  <p className="text-[11px] text-[#8696a0]">
                    {roomMessages.length} messages found
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => { onJoinRoom(inspectedRoom); onClose(); }}
                  className="flex items-center gap-1.5 bg-[#00a884] text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-[#029071] transition-colors"
                >
                  <LogIn size={14} />
                  <span>Join this Chat</span>
                </button>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 wa-chat-bg">
              {loadingMessages ? (
                <div className="text-center py-12 text-xs text-[#8696a0] animate-pulse">
                  Loading room messages...
                </div>
              ) : roomMessages.length === 0 ? (
                <div className="text-center py-12 text-xs text-[#8696a0]">
                  No messages in this room yet.
                </div>
              ) : (
                roomMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-lg p-2.5 rounded-xl text-xs space-y-1 shadow-sm ${
                      m.isDeleted
                        ? 'bg-[#202c33]/40 border border-[#2a3942] italic text-[#8696a0]'
                        : 'bg-[#202c33] border border-[#2a3942]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-purple-300">{m.sender}</span>
                      <span className="text-[10px] text-[#8696a0]">{formatTime(m.timestamp)}</span>
                    </div>

                    {m.isDeleted ? (
                      <p className="text-[11px] italic">🚫 This message was deleted</p>
                    ) : (
                      <>
                        {m.type === 'text' && <p className="whitespace-pre-wrap">{m.text}</p>}

                        {m.type === 'image' && (
                          <div className="space-y-1">
                            <img
                              src={m.fileUrl}
                              alt={m.fileName}
                              className="max-h-48 rounded object-cover"
                            />
                            {m.text && <p>{m.text}</p>}
                          </div>
                        )}

                        {m.type === 'video' && (
                          <video src={m.fileUrl} controls className="max-h-48 rounded" />
                        )}

                        {m.type === 'audio' && (
                          <audio src={m.fileUrl} controls className="w-full h-8" />
                        )}

                        {m.type === 'file' && (
                          <div className="flex items-center gap-2 p-2 bg-[#111b21] rounded">
                            <FileText size={18} className="text-[#00a884]" />
                            <span className="truncate flex-1">{m.fileName}</span>
                            <a
                              href={m.fileUrl}
                              download={m.fileName}
                              className="text-xs text-[#00a884] hover:underline"
                            >
                              Download ({formatFileSize(m.fileSize)})
                            </a>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Registered Users Directory View */}
        {activeTab === 'users' && (
          <div className="bg-[#111b21] border border-[#202c33] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#182229] border-b border-[#202c33] text-[#8696a0] uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Messages Sent</th>
                    <th className="px-4 py-3">Registered On</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#202c33]">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-[#202c33]/40 transition-colors">
                      <td className="px-4 py-3 font-semibold text-[#e9edef] flex items-center gap-2">
                        <span>{u.username}</span>
                        {u.isAdmin && (
                          <span className="bg-purple-500/20 text-purple-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                            ADMIN
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#8696a0]">
                        {u.isAdmin ? 'Developer / Admin' : 'Standard User'}
                      </td>
                      <td className="px-4 py-3 font-mono">{u.messageCount}</td>
                      <td className="px-4 py-3 text-[#8696a0]">
                        {new Date(u.createdAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDeleteUser(u.id, u.username)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 hover:text-red-300 rounded-lg text-xs font-medium transition-all active:scale-95 shadow-sm"
                          title="Permanently delete user account"
                        >
                          <Trash2 size={13} />
                          <span>Delete User</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
