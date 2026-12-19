import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSocket } from './hooks/useSocket';
import { Sidebar } from './components/Sidebar';
import { ChatHeader } from './components/ChatHeader';
import { MessageBubble } from './components/MessageBubble';
import { ChatInput } from './components/ChatInput';
import { FilePreviewModal } from './components/FilePreviewModal';
import { MediaLightbox } from './components/MediaLightbox';
import { MediaDrawer } from './components/MediaDrawer';
import { AuthModal } from './components/AuthModal';
import { ContextMenu } from './components/ContextMenu';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { StarredBar } from './components/StarredBar';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminPasskeyModal } from './components/AdminPasskeyModal';
import { AdminLogin } from './components/AdminLogin';
import { KDramaPortal } from './components/KDramaPortal';
import { JoinRoomModal } from './components/JoinRoomModal';
import { DeleteRoomModal } from './components/DeleteRoomModal';
import { InstallModal } from './components/InstallModal';
import { LocalhostNotice } from './components/LocalhostNotice';
import { deriveRoomKey } from './utils/crypto';
import { formatDateDivider, isSameCalendarDay, getAvatarColor, getInitials } from './utils/formatters';
import { subscribeUserToPush } from './utils/pushSubscription';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  UploadCloud, Search, X, ChevronDown, Hash, Plus, DoorOpen,
  Menu, EyeOff, LogOut, ShieldCheck, Download, Sparkles, AlertTriangle
} from 'lucide-react';

function checkIsAdminPath() {
  const path = window.location.pathname;
  const search = new URLSearchParams(window.location.search);
  return path === '/admin' || path.startsWith('/admin/') || search.get('admin') !== null || search.get('view') === 'admin';
}

export default function App() {
  const queryParams = new URLSearchParams(window.location.search);
  const roomParam = queryParams.get('room');

  // Auth state
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('kd_token') || '');
  const [user, setUser] = useState(() => localStorage.getItem('kd_user') || '');
  const [userPassword, setUserPassword] = useState('');
  const [room, setRoom] = useState(() => roomParam || localStorage.getItem('kd_room') || '');
  const [rooms, setRooms] = useState([]);
  const [pendingKnocks, setPendingKnocks] = useState([]);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [deleteRoomTarget, setDeleteRoomTarget] = useState(null);
  const [isDeletingRoom, setIsDeletingRoom] = useState(false);
  const [isAdmin, setIsAdmin] = useState(() => localStorage.getItem('kd_is_admin') === 'true');
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('kd_token')));
  const [authChecked, setAuthChecked] = useState(false);
  const { isStandalone, deferredPrompt, isModalOpen, openInstallPrompt, closeInstallPrompt, confirmInstall } = usePWAInstall();

  // Stealth Trapdoor mode: ALWAYS defaults to false on fresh load so K-Drama portal loads first!
  const [isUnlocked, setIsUnlocked] = useState(false);

  // Recent Apps / Task Switcher Privacy Screen Shield state
  const [isPrivacyShieldActive, setIsPrivacyShieldActive] = useState(false);

  // Dedicated Admin / Monitor view mode
  const [isAdminView, setIsAdminView] = useState(() => checkIsAdminPath());

  // Mobile view navigation: 'chat' | 'sidebar'
  const [mobileView, setMobileView] = useState('chat');

  // UI state
  const [pendingFile, setPendingFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState(null);
  const [showMediaDrawer, setShowMediaDrawer] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showStarredBar, setShowStarredBar] = useState(true);
  const [dismissedLimitWarningRoom, setDismissedLimitWarningRoom] = useState(null);

  // Context menu state
  const [contextMenu, setContextMenu] = useState(null); // { x, y, message }
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Active reply context state
  const [replyToMessage, setReplyToMessage] = useState(null);

  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  // Browser back/forward button navigation sync
  useEffect(() => {
    const handlePopState = () => {
      setIsAdminView(checkIsAdminPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // ── Secure Task-Switcher Overlay Hook (Linked strictly to visibilitychange) ──
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPrivacyShieldActive(document.visibilityState === 'hidden');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Verify existing token on load
  useEffect(() => {
    if (authToken) {
      fetch('/api/auth/me', { headers: { 'Authorization': `Bearer ${authToken}` } })
        .then(async (res) => {
          if (res.status === 401) {
            // Strictly ONLY wipe credentials on explicit 401 Unauthorized
            localStorage.removeItem('kd_token');
            localStorage.removeItem('kd_user');
            localStorage.removeItem('kd_is_admin');
            setAuthToken('');
            setUser('');
            setIsAdmin(false);
            setIsAuthenticated(false);
            return;
          }
          if (res.ok) {
            const data = await res.json();
            if (data.success && data.user) {
              setUser(data.user.username);
              setIsAdmin(Boolean(data.user.isAdmin));
              setIsAuthenticated(true);
              localStorage.setItem('kd_user', data.user.username);
              localStorage.setItem('kd_is_admin', String(Boolean(data.user.isAdmin)));
            }
          }
          // Server 502/503 during Render spin-up: preserve active state and token!
        })
        .catch((err) => {
          // Network errors or Render sleeping instance spin-up delay:
          // Keep cached credentials active so user is never logged out!
          console.warn('[Auth] Server wake-up delay or network error:', err);
        })
        .finally(() => {
          setAuthChecked(true);
        });
    } else {
      setAuthChecked(true);
    }
  }, []);

  // Sync background Web-Push subscription when user joins or switches room
  useEffect(() => {
    if (isAuthenticated && user && room) {
      subscribeUserToPush(user, room, authToken).catch((err) => {
        console.warn('[WebPush] Auto-subscribe error:', err);
      });
    }
  }, [isAuthenticated, user, room, authToken]);

  const fetchRooms = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/rooms', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setRooms(data.rooms || []);
          setPendingKnocks(data.pendingKnocks || []);
          if (Array.isArray(data.rooms)) {
            setRoom((currentRoom) => {
              if (currentRoom && data.rooms.some((r) => r.code === currentRoom)) {
                return currentRoom;
              }
              if (roomParam && data.rooms.some((r) => r.code === roomParam)) {
                return roomParam;
              }
              // Active room variable state strictly defaults to null/blank upon every new login
              return '';
            });
          }
        }
      }
    } catch (e) {
      console.error('[Rooms API fetch error]:', e);
    }
  }, [authToken, roomParam]);

  useEffect(() => {
    if (isAuthenticated && authToken) {
      fetchRooms();
    }
  }, [isAuthenticated, authToken, fetchRooms]);

  // Keep active room saved in localStorage
  useEffect(() => {
    if (room && typeof window !== 'undefined') {
      localStorage.setItem('kd_room', room);
    }
  }, [room]);

  // Invisible E2EE Key Derivation in memory using User Password + newly selected Room Code
  useEffect(() => {
    if (room && userPassword) {
      deriveRoomKey(userPassword, room).catch((err) => {
        console.warn('[E2EE] Memory key derivation note:', err);
      });
    }
  }, [room, userPassword]);

  const handleForceLogout = useCallback((reason) => {
    localStorage.removeItem('kd_token');
    localStorage.removeItem('kd_user');
    localStorage.removeItem('kd_room');
    localStorage.removeItem('kd_is_admin');
    setAuthToken('');
    setUser('');
    setUserPassword('');
    setIsAdmin(false);
    setIsAuthenticated(false);
    alert(reason || 'Your account was deleted by an administrator.');
  }, []);

  const handleRoomDeleted = useCallback((deletedRoom, message) => {
    alert(message || `Room "${deletedRoom}" was deleted by an administrator.`);
    setRooms((prev) => {
      const next = prev.filter((r) => r.code !== deletedRoom);
      const fallback = next.length > 0 ? next[0].code : '';
      setRoom(fallback);
      if (fallback) localStorage.setItem('kd_room', fallback);
      else localStorage.removeItem('kd_room');
      return next;
    });
  }, []);

  const handleKnockRequest = useCallback((knockData) => {
    setPendingKnocks((prev) => {
      if (prev.some((k) => k.roomCode === knockData.roomCode && k.requester === knockData.requester)) {
        return prev;
      }
      return [...prev, {
        id: knockData.roomCode + '-' + knockData.requester,
        roomCode: knockData.roomCode,
        requester: knockData.requester,
        requestedAt: knockData.requestedAt || Date.now()
      }];
    });
  }, []);

  const handleKnockApproved = useCallback(({ roomCode }) => {
    fetchRooms();
    setRoom(roomCode);
    localStorage.setItem('kd_room', roomCode);
    setMobileView('chat');
    alert(`🎉 You have been approved to enter room #${roomCode}!`);
  }, [fetchRooms]);

  const handleKnockRejected = useCallback(({ roomCode }) => {
    alert(`Your request to join room #${roomCode} was declined.`);
  }, []);

  const socketOptions = useMemo(() => ({
    onRoomDeleted: handleRoomDeleted,
    onForceLogout: handleForceLogout,
    onKnockRequest: handleKnockRequest,
    onKnockApproved: handleKnockApproved,
    onKnockRejected: handleKnockRejected
  }), [handleRoomDeleted, handleForceLogout, handleKnockRequest, handleKnockApproved, handleKnockRejected]);

  const { messages, roomUsers, typingUsers, sendMessage, retrySendMessage, sendTyping, markRead, deleteMessage, toggleStar } =
    useSocket(isAuthenticated ? room : null, isAuthenticated ? user : null, socketOptions);

  // Sync URL when in regular chat mode
  useEffect(() => {
    if (!isAdminView) {
      const url = new URL(window.location);
      if (url.pathname === '/admin') {
        url.pathname = '/';
      }
      if (room) {
        url.searchParams.set('room', room);
        localStorage.setItem('kd_room', room);
      } else {
        url.searchParams.delete('room');
      }
      url.searchParams.delete('admin');
      url.searchParams.delete('view');
      window.history.replaceState({}, '', url);
    }
  }, [room, isAdminView]);

  // Smart programmatic scroll to bottom
  const scrollToBottom = useCallback((behavior = 'smooth') => {
    const el = chatContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior });
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior });
    }
  }, []);

  // Viewport scroll listener: detect if scrolled up past 300px from bottom
  const handleScroll = useCallback(() => {
    const el = chatContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 300);
    isNearBottomRef.current = distanceFromBottom <= 150;
  }, []);

  const prevMessagesLengthRef = useRef(messages.length);
  const prevLastMsgIdRef = useRef(messages[messages.length - 1]?.id || null);

  // Automatically snap to bottom strictly ONLY on brand new message additions:
  // - If sent by current user, smoothly snap to bottom.
  // - If incoming from peer, snap to bottom ONLY if user is already anchored at bottom (isNearBottomRef.current).
  // - NEVER snap on read receipts, delivery ticks, deletions, star updates, or typing changes.
  // - NEVER snap when user has scrolled up to inspect history.
  useEffect(() => {
    const prevLen = prevMessagesLengthRef.current;
    const prevLastId = prevLastMsgIdRef.current;
    const currentLen = messages.length;
    const currentLastMsg = messages[currentLen - 1];
    const currentLastId = currentLastMsg?.id;

    // Update tracking refs
    prevMessagesLengthRef.current = currentLen;
    prevLastMsgIdRef.current = currentLastId;

    // Detect if a brand new message payload was actually appended to the active room array
    const isNewMessageAppended = currentLen > prevLen && currentLastId && currentLastId !== prevLastId;

    if (!isNewMessageAppended) {
      // Background viewport updates, read receipts, delivery ticks, typing switches -> do NOT scroll
      return;
    }

    const isSentByMe = currentLastMsg && currentLastMsg.sender === user;

    if (isSentByMe) {
      requestAnimationFrame(() => {
        scrollToBottom('smooth');
      });
    } else if (isNearBottomRef.current) {
      requestAnimationFrame(() => {
        scrollToBottom('auto');
      });
    }
  }, [messages, user, scrollToBottom]);

  // Reset scroll state and anchor bottom when switching rooms
  useEffect(() => {
    isNearBottomRef.current = true;
    setShowScrollBottom(false);
    prevMessagesLengthRef.current = 0;
    prevLastMsgIdRef.current = null;
    requestAnimationFrame(() => {
      scrollToBottom('auto');
    });
  }, [room, scrollToBottom]);

  // ── Auth handlers ──
  const handleAuth = ({ user: authUser, token, password }) => {
    setUser(authUser.username);
    setIsAdmin(Boolean(authUser.isAdmin));
    setAuthToken(token);
    setUserPassword(password || '');
    localStorage.setItem('kd_user', authUser.username);
    localStorage.setItem('kd_token', token);
    localStorage.setItem('kd_is_admin', String(Boolean(authUser.isAdmin)));
    localStorage.removeItem('kd_room');
    setRoom('');
    setIsAuthenticated(true);
    setMobileView('chat');
  };

  const handleAdminDirectLogin = ({ user: authUser, token }) => {
    setUser(authUser.username);
    setIsAdmin(true);
    setAuthToken(token);
    localStorage.setItem('kd_user', authUser.username);
    localStorage.setItem('kd_token', token);
    localStorage.setItem('kd_is_admin', 'true');
    setIsAuthenticated(true);
    setIsAdminView(true);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
    } catch (e) { /* ignore */ }
    localStorage.removeItem('kd_token');
    localStorage.removeItem('kd_user');
    localStorage.removeItem('kd_room');
    localStorage.removeItem('kd_is_admin');
    setAuthToken('');
    setUser('');
    setUserPassword('');
    setRoom('');
    setRooms([]);
    setPendingKnocks([]);
    setIsAdmin(false);
    setIsAuthenticated(false);
    setIsAdminView(false);
    setIsUnlocked(false);
    setMobileView('chat');
    setReplyToMessage(null);
  };

  const handleChangeRoom = (newRoom) => {
    if (newRoom !== room) {
      setRoom(newRoom);
      localStorage.setItem('kd_room', newRoom);
      if (userPassword) {
        deriveRoomKey(userPassword, newRoom).catch(() => {});
      }
    }
    setMobileView('chat');
    setIsAdminView(false);
    setReplyToMessage(null);
  };

  const handleCreateRoom = async () => {
    try {
      const res = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (res.ok && data.success && data.room) {
        setRooms((prev) => [data.room, ...prev]);
        setRoom(data.room.code);
        localStorage.setItem('kd_room', data.room.code);
        setMobileView('chat');
        if (userPassword) {
          deriveRoomKey(userPassword, data.room.code).catch(() => {});
        }
      } else {
        alert(data.error || 'Failed to create room.');
      }
    } catch (e) {
      alert('Could not connect to server.');
    }
  };

  const handleApproveKnock = async (roomCode, requester) => {
    try {
      const res = await fetch('/api/rooms/approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ roomCode, requester })
      });
      if (res.ok) {
        setPendingKnocks((prev) => prev.filter((k) => !(k.roomCode === roomCode && k.requester === requester)));
        fetchRooms();
      }
    } catch (e) {
      console.error('Approve knock error:', e);
    }
  };

  const handleRejectKnock = async (roomCode, requester) => {
    try {
      const res = await fetch('/api/rooms/reject', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ roomCode, requester })
      });
      if (res.ok) {
        setPendingKnocks((prev) => prev.filter((k) => !(k.roomCode === roomCode && k.requester === requester)));
      }
    } catch (e) {
      console.error('Reject knock error:', e);
    }
  };

  const handleConfirmDeleteRoom = async (roomCode) => {
    try {
      setIsDeletingRoom(true);
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomCode)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to delete room.');
        return;
      }
      setRooms((prev) => {
        const next = prev.filter((r) => r.code !== roomCode);
        if (room === roomCode) {
          const nextActive = next.length > 0 ? next[0].code : '';
          setRoom(nextActive);
          if (nextActive) localStorage.setItem('kd_room', nextActive);
          else localStorage.removeItem('kd_room');
        }
        return next;
      });
      setDeleteRoomTarget(null);
    } catch (e) {
      alert('Could not delete room.');
    } finally {
      setIsDeletingRoom(false);
    }
  };

  const openAdminView = () => {
    setIsAdminView(true);
    window.history.pushState({}, '', '/admin');
  };

  const closeAdminView = () => {
    setIsAdminView(false);
    window.history.pushState({}, '', room ? `/?room=${encodeURIComponent(room)}` : '/');
  };

  // ── Send Message Handler ──
  const handleSendMessage = (msgData) => {
    const messageId = window.crypto?.randomUUID ? window.crypto.randomUUID() : (Date.now() + '-' + Math.random().toString(36).substring(2, 9));
    sendMessage({
      id: messageId,
      text: msgData.text || '',
      type: msgData.type || 'text',
      replyTo: msgData.replyTo ? {
        id: msgData.replyTo.id,
        sender: msgData.replyTo.sender,
        text: msgData.replyTo.text,
        type: msgData.replyTo.type,
        fileName: msgData.replyTo.fileName
      } : null
    });
    setReplyToMessage(null);
    requestAnimationFrame(() => {
      scrollToBottom('smooth');
    });
  };

  // ── File upload ──
  const handleUploadAndSend = async (file, caption = '') => {
    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${authToken}` },
        body: formData
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();

      const messageId = window.crypto?.randomUUID ? window.crypto.randomUUID() : (Date.now() + '-' + Math.random().toString(36).substring(2, 9));

      sendMessage({
        id: messageId,
        text: caption || '',
        type: data.fileType,
        fileUrl: data.fileUrl,
        fileName: data.fileName,
        fileSize: data.fileSize
      });
      setPendingFile(null);
      requestAnimationFrame(() => {
        scrollToBottom('smooth');
      });
    } catch (err) {
      console.error('[Upload error]:', err);
      alert('Failed to upload file.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAudioRecordSend = async (audioFile) => {
    await handleUploadAndSend(audioFile, '');
  };

  // ── Context menu ──
  const handleContextMenu = useCallback((e, message) => {
    if (e.preventDefault) e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, message });
  }, []);

  const handleDeleteConfirm = (messageId) => {
    deleteMessage(messageId);
    setDeleteTarget(null);
  };

  const handleToggleStar = useCallback((messageId, starred) => {
    toggleStar(messageId, starred);
  }, [toggleStar]);

  const scrollToMessage = (msgId) => {
    const el = document.getElementById(`msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-2', 'ring-yellow-400/50', 'rounded-lg');
      setTimeout(() => el.classList.remove('ring-2', 'ring-yellow-400/50', 'rounded-lg'), 2000);
    }
  };

  // ── Drag & drop ──
  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { if (e.currentTarget.contains(e.relatedTarget)) return; setIsDragging(false); };
  const handleDrop = (e) => {
    e.preventDefault(); setIsDragging(false);
    if (e.dataTransfer.files?.[0]) setPendingFile(e.dataTransfer.files[0]);
  };

  // Derived state
  const otherUsers = roomUsers.filter((u) => u.name !== user);
  const activeFriendName = otherUsers.length > 0 ? otherUsers[0].name : (room ? `Room #${room}` : 'Workspace');
  const isFriendOnline = otherUsers.length > 0;
  const isFriendTyping = typingUsers.some((u) => u !== user);
  const starredMessages = messages.filter((m) => m.isStarred && !m.isDeleted);

  const filteredMessages = searchQuery.trim()
    ? messages.filter(
        (m) =>
          (m.text && m.text.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (m.fileName && m.fileName.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : messages;

  // Group messages into calendar date sections so dividers never stack
  const messageGroups = useMemo(() => {
    if (!filteredMessages || filteredMessages.length === 0) return [];

    const sorted = [...filteredMessages].sort(
      (a, b) => (Number(a.timestamp) || 0) - (Number(b.timestamp) || 0)
    );

    const groups = [];
    let currentGroup = null;

    for (const msg of sorted) {
      const divider = formatDateDivider(msg.timestamp);
      const groupKey = divider || 'UNKNOWN';

      if (!currentGroup || currentGroup.date !== groupKey) {
        currentGroup = {
          date: divider,
          messages: [msg]
        };
        groups.push(currentGroup);
      } else {
        currentGroup.messages.push(msg);
      }
    }

    return groups;
  }, [filteredMessages]);

  // ── K-Drama Streaming Portal Masquerade (Always loads first on fresh app launch) ──
  if (!isAdminView && !isUnlocked) {
    return (
      <>
        <KDramaPortal
          onUnlockChat={() => setIsUnlocked(true)}
          isShieldMode={isPrivacyShieldActive}
          onInstallClick={openInstallPrompt}
          isStandalone={isStandalone}
        />
        <InstallModal
          isOpen={isModalOpen}
          onClose={closeInstallPrompt}
          deferredPrompt={deferredPrompt}
          onConfirmInstall={confirmInstall}
        />
        <LocalhostNotice />
      </>
    );
  }

  if (!authChecked) {
    return (
      <div className="h-dvh min-h-dvh w-screen bg-[#0c1317] flex items-center justify-center">
        <div className="text-[#8696a0] text-sm animate-pulse">Loading K_D ROOM...</div>
      </div>
    );
  }

  // ── If user is accessing the dedicated /admin link ──
  if (isAdminView) {
    if (!isAuthenticated) {
      return (
        <AdminLogin
          onAdminLogin={handleAdminDirectLogin}
          onGoToChat={closeAdminView}
        />
      );
    }

    if (!isAdmin) {
      return (
        <AdminPasskeyModal
          authToken={authToken}
          onSuccess={() => setIsAdmin(true)}
          onClose={closeAdminView}
        />
      );
    }

    return (
      <AdminDashboard
        authToken={authToken}
        onClose={closeAdminView}
        onJoinRoom={(targetRoom) => {
          handleChangeRoom(targetRoom);
          closeAdminView();
        }}
      />
    );
  }

  // ── Regular chat sign in flow ──
  if (!isAuthenticated) {
    return (
      <div className="relative h-dvh w-screen overflow-hidden">
        {isPrivacyShieldActive && (
          <div className="fixed inset-0 z-[9999] bg-[#070b12] flex flex-col justify-between p-6 pointer-events-none select-none">
            <div className="relative z-10 flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-wider text-rose-400">
                KD<span className="text-white">DRAMA</span>
              </span>
            </div>
            <img 
              src="https://static.tvmaze.com/uploads/images/original_untouched/551/1377828.jpg" 
              alt="" 
              className="absolute inset-0 w-full h-full object-cover brightness-[0.35] filter contrast-125 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-[#070b12]/60 to-transparent pointer-events-none" />
          </div>
        )}
        <AuthModal onAuth={handleAuth} />
        <LocalhostNotice />
      </div>
    );
  }

  return (
    <div
      className={`flex h-dvh min-h-dvh w-screen bg-[#0c1317] overflow-hidden select-none relative ${
        isPrivacyShieldActive ? 'filter blur-sm brightness-50 pointer-events-none' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Secure Tailwind Task-Switcher Overlay: Active when document.visibilityState === 'hidden' */}
      {isPrivacyShieldActive && (
        <div className="fixed inset-0 z-[9999] bg-[#070b12] flex flex-col justify-between p-6 sm:p-12 pointer-events-none select-none animate-in fade-in duration-75">
          <div className="relative z-10 flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-600 via-purple-600 to-indigo-700 flex items-center justify-center shadow-lg">
              <span className="text-white text-xs font-bold">▶</span>
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-extrabold text-base tracking-wider text-rose-400">
                KD<span className="text-white">DRAMA</span>
              </span>
              <span className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold">
                Asian Stream HD
              </span>
            </div>
          </div>
          <div className="relative z-10 max-w-md space-y-2 pb-6">
            <span className="px-2 py-0.5 bg-rose-600 text-white rounded text-xs font-bold tracking-wide uppercase">
              TOP 1 GLOBAL
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white">Squid Game</h1>
            <p className="text-xs text-rose-300 font-medium">오징어 게임 • 4K ULTRA HD</p>
          </div>
          <img 
            src="https://static.tvmaze.com/uploads/images/original_untouched/551/1377828.jpg" 
            alt="" 
            className="absolute inset-0 w-full h-full object-cover brightness-[0.35] filter contrast-125 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-[#070b12]/60 to-transparent pointer-events-none" />
        </div>
      )}

      {/* Drag & Drop overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-[#00a884]/20 backdrop-blur-xs border-4 border-dashed border-[#00a884] flex flex-col items-center justify-center pointer-events-none p-4 text-center">
          <UploadCloud size={56} className="text-[#00a884] mb-3 animate-bounce" />
          <p className="text-base sm:text-lg font-bold text-white">Drop file to send to {activeFriendName}</p>
          <p className="text-xs text-white/80 mt-1">Photos, videos, audio, and documents supported</p>
        </div>
      )}

      {/* Sidebar: Discord-Style Multi-Room Workspace Left Sidebar */}
      <div className={`${mobileView === 'sidebar' ? 'flex' : 'hidden'} md:flex h-full w-full md:w-72 lg:w-80 shrink-0`}>
        <Sidebar
          currentUser={user}
          isAdmin={isAdmin}
          rooms={rooms}
          activeRoom={room}
          onSelectRoom={handleChangeRoom}
          onCreateRoom={handleCreateRoom}
          onOpenJoinModal={() => setIsJoinModalOpen(true)}
          onDeleteActiveRoom={(code) => setDeleteRoomTarget(code)}
          pendingKnocks={pendingKnocks}
          onApproveKnock={handleApproveKnock}
          onRejectKnock={handleRejectKnock}
          roomUsers={roomUsers}
          onLogout={handleLogout}
          onSelectChat={() => setMobileView('chat')}
        />
      </div>

      {/* Main Chat: Fluid width on desktop, full screen on mobile when active */}
      <main className={`${mobileView === 'chat' ? 'flex' : 'hidden'} md:flex flex-1 w-full md:w-2/3 flex-col h-full bg-[#0b141a] relative min-w-0`}>
        {!room ? (
          <div className="h-full flex flex-col bg-[#0b141a] overflow-hidden">
            {/* Top Workspace Header (Profile, Logout, Stealth Lock, Rooms Toggle) */}
            <div className="h-16 bg-[#202c33] px-3 sm:px-4 flex items-center justify-between border-b border-[#2a3942] z-20 shrink-0 select-none">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                {/* Mobile slide bar toggle button */}
                <button
                  onClick={() => setMobileView('sidebar')}
                  className="md:hidden p-2 -ml-1 text-[#aebac1] hover:text-[#e9edef] rounded-full active:bg-[#111b21] transition-colors shrink-0"
                  title="Open Channels Menu"
                >
                  <Menu size={20} />
                </button>

                {/* Profile Icon / Avatar */}
                <div className="relative shrink-0">
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-white text-xs sm:text-sm shadow-sm ${getAvatarColor(user)}`}>
                    {getInitials(user)}
                  </div>
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#00a884] border-2 border-[#202c33]" />
                </div>

                {/* Profile Name & Status */}
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#e9edef] font-semibold text-sm truncate">{user}</span>
                    {isAdmin && (
                      <span className="text-[9px] bg-purple-500/20 text-purple-300 font-bold px-1 rounded">DEV</span>
                    )}
                  </div>
                  <span className="text-[11px] sm:text-xs text-[#00a884] truncate font-medium">
                    Online • Workspace
                  </span>
                </div>
              </div>

              {/* Header Actions: Stealth Lock Disguise, PWA Download, Logout */}
              <div className="flex items-center gap-1 sm:gap-1.5 text-[#aebac1] shrink-0 flex-nowrap">
                {/* Mobile Channels quick toggle */}
                <button
                  onClick={() => setMobileView('sidebar')}
                  className="md:hidden px-2.5 py-1.5 bg-[#111b21] hover:bg-[#182229] border border-[#2a3942] text-xs font-semibold text-[#e9edef] rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="View Channels"
                >
                  <Hash size={13} className="text-[#00a884]" />
                  <span>Rooms ({rooms.length})</span>
                </button>

                {/* Download / Add to Home Screen Button */}
                {!isStandalone && (
                  <button
                    onClick={openInstallPrompt}
                    className="flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-1.5 bg-[#111b21] hover:bg-[#182229] border border-[#2a3942] text-[#e9edef] hover:text-[#00a884] rounded-lg transition-colors cursor-pointer text-xs font-semibold shadow-sm"
                    title="Download / Add to Mobile Desktop or Home Screen"
                  >
                    <Download size={15} className="text-[#00a884] stroke-[2.5]" />
                    <span className="hidden sm:inline">Download</span>
                  </button>
                )}

                {/* Closing Stealth: Disguise as K-Drama Portal */}
                <button
                  onClick={() => setIsUnlocked(false)}
                  className="p-2 hover:bg-[#111b21]/60 hover:text-rose-400 rounded-full transition-colors cursor-pointer"
                  title="Disguise as K-Drama Portal (Stealth Mode)"
                >
                  <EyeOff size={18} />
                </button>

                {/* Logout Tab */}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-1.5 hover:bg-red-500/20 text-[#8696a0] hover:text-red-400 rounded-lg transition-colors cursor-pointer text-xs font-semibold"
                  title="Log Out"
                >
                  <LogOut size={16} />
                  <span className="hidden sm:inline">Log Out</span>
                </button>
              </div>
            </div>

            {/* Central Workspace Body */}
            <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center text-center p-6 bg-[#0b141a]">
              <div className="max-w-md w-full flex flex-col items-center space-y-4">
                {/* Profile Icon in Center */}
                <div className="relative">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-white text-2xl shadow-xl ${getAvatarColor(user)}`}>
                    {getInitials(user)}
                  </div>
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#00a884] border-2 border-[#0b141a]" />
                </div>

                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#e9edef]">Workspace</h2>
                  <p className="text-sm text-[#8696a0] leading-relaxed">
                    Welcome to your Workspace. Create a new 6-digit channel or enter an existing numeric code to begin a conversation.
                  </p>
                </div>

                {/* Action Buttons: Create Room & Join Room */}
                <div className="flex items-center justify-center gap-3 pt-1">
                  <button
                    onClick={handleCreateRoom}
                    className="px-5 py-2.5 bg-[#00a884] hover:bg-[#029071] active:scale-95 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <Plus size={16} className="stroke-[2.5]" />
                    <span>Create Room</span>
                  </button>
                  <button
                    onClick={() => setIsJoinModalOpen(true)}
                    className="px-5 py-2.5 bg-[#202c33] hover:bg-[#2a3942] active:scale-95 border border-[#2a3942] text-[#e9edef] text-xs font-semibold rounded-xl flex items-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <DoorOpen size={16} className="text-[#00a884]" />
                    <span>Join Room</span>
                  </button>
                </div>

                {/* Informative Cards / About Rooms Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full pt-4 text-left">
                  <div className="bg-[#111b21] border border-[#222e35] rounded-xl p-3.5 space-y-1 shadow-sm">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#e9edef]">
                      <Hash size={14} className="text-[#00a884]" />
                      <span>6-Digit Channels</span>
                    </div>
                    <p className="text-[11px] text-[#8696a0] leading-snug">
                      Create private numerical channels where you are Host and control access approvals.
                    </p>
                  </div>

                  <div className="bg-[#111b21] border border-[#222e35] rounded-xl p-3.5 space-y-1 shadow-sm">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#e9edef]">
                      <ShieldCheck size={14} className="text-[#00a884]" />
                      <span>E2EE Security</span>
                    </div>
                    <p className="text-[11px] text-[#8696a0] leading-snug">
                      In-memory PBKDF2 AES-GCM keys protect conversations with zero data exposure.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <ChatHeader
              friendName={activeFriendName}
              isFriendOnline={isFriendOnline}
              isFriendTyping={isFriendTyping}
              room={room}
              isHost={rooms.find((r) => r.code === room)?.isHost || false}
              isAdmin={isAdmin}
              onToggleMediaDrawer={() => setShowMediaDrawer((p) => !p)}
              onToggleSearch={() => setShowSearch((p) => !p)}
              onDeleteRoom={(code) => setDeleteRoomTarget(code)}
              onLogout={handleLogout}
              onLock={() => setIsUnlocked(false)}
              onBack={() => setMobileView('sidebar')}
              onInstallClick={openInstallPrompt}
              isStandalone={isStandalone}
            />

            {/* Message search bar */}
            {showSearch && (
              <div className="bg-[#111b21] px-3 sm:px-4 py-2 border-b border-[#222e35] flex items-center gap-2 z-10 animate-in slide-in-from-top-1">
                <Search size={16} className="text-[#8696a0] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search in chat..."
                  autoFocus
                  className="flex-1 bg-transparent text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="p-1 text-[#8696a0] hover:text-[#e9edef]">
                    <X size={15} />
                  </button>
                )}
              </div>
            )}

            {/* Pinned Starred Bar */}
            {showStarredBar && starredMessages.length > 0 && (
              <StarredBar
                starredMessages={starredMessages}
                onScrollToMessage={scrollToMessage}
                onClose={() => setShowStarredBar(false)}
              />
            )}

            {/* Room Message Limit Warning Banner (triggers at 1400+ messages) */}
            {messages.length >= 1400 && dismissedLimitWarningRoom !== room && (
              <div className="bg-amber-500/15 border-b border-amber-500/30 px-3 sm:px-4 py-2 flex items-center justify-between gap-2.5 z-10 animate-in slide-in-from-top-1 text-amber-300">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle size={16} className="text-amber-400 shrink-0" />
                  <p className="text-xs font-medium leading-tight">
                    <span className="font-bold">Notice:</span> This room has reached <span className="font-bold underline">{messages.length}</span> messages and is approaching the 1,500 text limit!
                  </p>
                </div>
                <button
                  onClick={() => setDismissedLimitWarningRoom(room)}
                  className="p-1 text-amber-400 hover:text-amber-200 transition-colors shrink-0"
                  title="Dismiss alert"
                  aria-label="Dismiss alert"
                >
                  <X size={15} />
                </button>
              </div>
            )}

            {/* Message Feed */}
            <div
              ref={chatContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto px-2.5 sm:px-8 md:px-12 py-3 sm:py-4 wa-chat-bg relative"
              onClick={() => {
                setContextMenu(null);
                if (!showStarredBar && starredMessages.length > 0) setShowStarredBar(true);
              }}
            >
              {messageGroups.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4">
                  <div className="bg-[#182229] border border-[#222e35] rounded-2xl p-5 sm:p-6 max-w-sm shadow-xl">
                    <p className="text-sm font-semibold text-[#e9edef] mb-1">Welcome to #{room}!</p>
                    <p className="text-xs text-[#8696a0] leading-relaxed">
                      Send a message, photo, voice note, or drop a file to start chatting in this 6-digit channel.
                    </p>
                  </div>
                </div>
              ) : (
                messageGroups.map((group, groupIdx) => (
                  <div key={`${group.date || 'group'}-${groupIdx}`} className="relative">
                    {group.date && (
                      <div className="sticky top-2 z-10 flex justify-center my-2.5 sm:my-3 pointer-events-none">
                        <span className="bg-[#182229]/95 backdrop-blur-xs border border-[#222e35] text-[10.5px] sm:text-[11.5px] font-medium text-[#8696a0] px-3.5 py-1 rounded-lg uppercase tracking-wider shadow-md select-none pointer-events-auto">
                          {group.date}
                        </span>
                      </div>
                    )}
                    {group.messages.map((msg) => (
                      <MessageBubble
                        key={msg.id}
                        message={msg}
                        currentUser={user}
                        onMediaClick={setLightboxMedia}
                        onContextMenu={handleContextMenu}
                        onReply={setReplyToMessage}
                        onRetry={retrySendMessage}
                      />
                    ))}
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Floating "Scroll to Bottom" Navigator Button */}
            {showScrollBottom && (
              <button
                onClick={() => scrollToBottom('smooth')}
                aria-label="Scroll to bottom"
                title="Scroll to bottom"
                className="absolute right-5 sm:right-8 bottom-20 z-20 w-10 h-10 rounded-full bg-[#202c33] hover:bg-[#2a3942] border border-[#313d45] text-[#8696a0] hover:text-[#e9edef] shadow-2xl flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 animate-in fade-in zoom-in-95 cursor-pointer"
              >
                <ChevronDown size={22} className="stroke-[2.5]" />
              </button>
            )}

            {/* Input Bar */}
            <ChatInput
              onSendMessage={handleSendMessage}
              onFileSelect={setPendingFile}
              onAudioRecordSend={handleAudioRecordSend}
              onTyping={sendTyping}
              replyTo={replyToMessage}
              onCancelReply={() => setReplyToMessage(null)}
            />
          </>
        )}
      </main>

      {/* Shared Media Drawer */}
      {showMediaDrawer && (
        <MediaDrawer
          messages={messages}
          onClose={() => setShowMediaDrawer(false)}
          onMediaClick={setLightboxMedia}
        />
      )}

      {/* Pre-send File Preview Modal */}
      {pendingFile && (
        <FilePreviewModal
          file={pendingFile}
          isUploading={isUploading}
          onSend={handleUploadAndSend}
          onCancel={() => setPendingFile(null)}
        />
      )}

      {/* Fullscreen Lightbox */}
      {lightboxMedia && (
        <MediaLightbox
          media={lightboxMedia}
          onClose={() => setLightboxMedia(null)}
        />
      )}

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          message={contextMenu.message}
          currentUser={user}
          onClose={() => setContextMenu(null)}
          onDelete={(msg) => { setDeleteTarget(msg); setContextMenu(null); }}
          onToggleStar={handleToggleStar}
          onReply={setReplyToMessage}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteConfirmModal
          message={deleteTarget}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {/* Join Room / Knock to Enter Modal */}
      <JoinRoomModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        authToken={authToken}
        onKnock={({ roomCode, status }) => {
          if (status === 'approved') {
            fetchRooms();
            handleChangeRoom(roomCode);
          }
        }}
      />

      {/* Delete Room Confirmation Modal (Host Action) */}
      <DeleteRoomModal
        roomCode={deleteRoomTarget}
        loading={isDeletingRoom}
        onConfirm={handleConfirmDeleteRoom}
        onCancel={() => setDeleteRoomTarget(null)}
      />

      {/* PWA / Desktop Install Confirmation & Permission Modal */}
      <InstallModal
        isOpen={isModalOpen}
        onClose={closeInstallPrompt}
        deferredPrompt={deferredPrompt}
        onConfirmInstall={confirmInstall}
      />
      <LocalhostNotice />
    </div>
  );
}
