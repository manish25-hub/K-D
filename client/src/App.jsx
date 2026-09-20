import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import { RoomKeyModal } from './components/RoomKeyModal';
import { formatDateDivider } from './utils/formatters';
import { subscribeUserToPush } from './utils/pushSubscription';
import { encryptMessage, clearDecryptionCache } from './utils/crypto';
import { UploadCloud, Search, X } from 'lucide-react';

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
  const [room, setRoom] = useState(() => roomParam || localStorage.getItem('kd_room') || 'friends-chat');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // End-to-End Encryption (E2EE) state: held strictly in temporary React memory
  const [roomCryptoKey, setRoomCryptoKey] = useState(null);
  const [keyFingerprint, setKeyFingerprint] = useState('');
  const [showRoomKeyModal, setShowRoomKeyModal] = useState(false);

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

  // Context menu state
  const [contextMenu, setContextMenu] = useState(null); // { x, y, message }
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Active reply context state
  const [replyToMessage, setReplyToMessage] = useState(null);

  const messagesEndRef = useRef(null);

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
        .then(res => res.json())
        .then(data => {
          if (data.success && data.user) {
            setUser(data.user.username);
            setIsAdmin(Boolean(data.user.isAdmin));
            setIsAuthenticated(true);
          } else {
            localStorage.removeItem('kd_token');
            localStorage.removeItem('kd_user');
            setAuthToken('');
            setUser('');
            setIsAdmin(false);
          }
          setAuthChecked(true);
        })
        .catch(() => {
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

  const { messages, roomUsers, typingUsers, sendMessage, sendTyping, markRead, deleteMessage, toggleStar } =
    useSocket(isAuthenticated ? room : null, isAuthenticated ? user : null);

  // Sync URL when in regular chat mode
  useEffect(() => {
    if (!isAdminView && room) {
      const url = new URL(window.location);
      if (url.pathname === '/admin') {
        url.pathname = '/';
      }
      url.searchParams.set('room', room);
      url.searchParams.delete('admin');
      url.searchParams.delete('view');
      window.history.replaceState({}, '', url);
      localStorage.setItem('kd_room', room);
    }
  }, [room, isAdminView]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Auth handlers ──
  const handleAuth = ({ user: authUser, token, room: selectedRoom }) => {
    setUser(authUser.username);
    setIsAdmin(Boolean(authUser.isAdmin));
    setAuthToken(token);
    setRoom(selectedRoom);
    localStorage.setItem('kd_user', authUser.username);
    localStorage.setItem('kd_token', token);
    localStorage.setItem('kd_room', selectedRoom);
    setIsAuthenticated(true);
    setMobileView('chat');
    setRoomCryptoKey(null);
    setKeyFingerprint('');
    clearDecryptionCache();
    setShowRoomKeyModal(true);
  };

  const handleAdminDirectLogin = ({ user: authUser, token }) => {
    setUser(authUser.username);
    setIsAdmin(true);
    setAuthToken(token);
    localStorage.setItem('kd_user', authUser.username);
    localStorage.setItem('kd_token', token);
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
    setAuthToken('');
    setUser('');
    setIsAdmin(false);
    setIsAuthenticated(false);
    setIsAdminView(false);
    setIsUnlocked(false);
    setMobileView('chat');
    setReplyToMessage(null);
    setRoomCryptoKey(null);
    setKeyFingerprint('');
    clearDecryptionCache();
    setShowRoomKeyModal(false);
  };

  const handleChangeRoom = (newRoom) => {
    if (newRoom !== room) {
      setRoom(newRoom);
      localStorage.setItem('kd_room', newRoom);
      setRoomCryptoKey(null);
      setKeyFingerprint('');
      clearDecryptionCache();
      setShowRoomKeyModal(true);
    }
    setMobileView('chat');
    setIsAdminView(false);
    setReplyToMessage(null);
  };

  const handleSetRoomKey = ({ cryptoKey, fingerprint }) => {
    setRoomCryptoKey(cryptoKey);
    setKeyFingerprint(fingerprint);
    setShowRoomKeyModal(false);
  };

  // Auto-prompt key modal when in authenticated chat without active room key
  useEffect(() => {
    if (isAuthenticated && isUnlocked && !isAdminView && !roomCryptoKey) {
      setShowRoomKeyModal(true);
    }
  }, [isAuthenticated, isUnlocked, isAdminView, roomCryptoKey, room]);

  const openAdminView = () => {
    setIsAdminView(true);
    window.history.pushState({}, '', '/admin');
  };

  const closeAdminView = () => {
    setIsAdminView(false);
    window.history.pushState({}, '', room ? `/?room=${encodeURIComponent(room)}` : '/');
  };

  // ── Encrypt-Before-Send Message Handler ──
  const handleEncryptedSendMessage = async (msgData) => {
    if (!roomCryptoKey) {
      setShowRoomKeyModal(true);
      return;
    }

    try {
      const messageId = window.crypto?.randomUUID ? window.crypto.randomUUID() : (Date.now() + '-' + Math.random().toString(36).substring(2, 9));
      const plainText = msgData.text || '';
      const { ciphertext, iv } = await encryptMessage(plainText, roomCryptoKey);

      sendMessage({
        id: messageId,
        text: ciphertext,
        iv,
        type: msgData.type || 'text',
        replyTo: msgData.replyTo ? {
          id: msgData.replyTo.id,
          sender: msgData.replyTo.sender,
          text: msgData.replyTo.text,
          iv: msgData.replyTo.iv,
          type: msgData.replyTo.type,
          fileName: msgData.replyTo.fileName
        } : null
      });
      setReplyToMessage(null);
    } catch (err) {
      console.error('[E2EE] Encryption failed before send:', err);
      alert('Failed to encrypt message with the room key. Please check your key.');
    }
  };

  // ── File upload ──
  const handleUploadAndSend = async (file, caption = '') => {
    if (!roomCryptoKey) {
      setShowRoomKeyModal(true);
      return;
    }

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();

      const messageId = window.crypto?.randomUUID ? window.crypto.randomUUID() : (Date.now() + '-' + Math.random().toString(36).substring(2, 9));
      let encryptedCaption = '';
      let captionIv = '';

      if (caption) {
        const enc = await encryptMessage(caption, roomCryptoKey);
        encryptedCaption = enc.ciphertext;
        captionIv = enc.iv;
      }

      sendMessage({
        id: messageId,
        text: encryptedCaption,
        iv: captionIv,
        type: data.fileType,
        fileUrl: data.fileUrl,
        fileName: data.fileName,
        fileSize: data.fileSize
      });
      setPendingFile(null);
    } catch (err) {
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
  const activeFriendName = otherUsers.length > 0 ? otherUsers[0].name : 'Friend';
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

  let lastDividerDate = '';

  // ── K-Drama Streaming Portal Masquerade (Always loads first on fresh app launch) ──
  if (!isAdminView && !isUnlocked) {
    return <KDramaPortal onUnlockChat={() => setIsUnlocked(true)} />;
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
        <AuthModal initialRoom={room} onAuth={handleAuth} />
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

      {/* Sidebar: Fluid 1/3 width on desktop, full screen on mobile when active */}
      <div className={`${mobileView === 'sidebar' ? 'flex' : 'hidden'} md:flex h-full w-full md:w-1/3 md:min-w-[320px] md:max-w-[420px] shrink-0`}>
        <Sidebar
          currentUser={user}
          isAdmin={isAdmin}
          room={room}
          onChangeRoom={handleChangeRoom}
          roomUsers={roomUsers}
          lastMessage={messages[messages.length - 1]}
          activeFriendName={activeFriendName}
          isFriendOnline={isFriendOnline}
          onLogout={handleLogout}
          onSelectChat={() => setMobileView('chat')}
          cryptoKey={roomCryptoKey}
          keyFingerprint={keyFingerprint}
        />
      </div>

      {/* Main Chat: Fluid 2/3 width on desktop, full screen on mobile when active */}
      <main className={`${mobileView === 'chat' ? 'flex' : 'hidden'} md:flex flex-1 w-full md:w-2/3 flex-col h-full bg-[#0b141a] relative min-w-0`}>
        <ChatHeader
          friendName={activeFriendName}
          isFriendOnline={isFriendOnline}
          isFriendTyping={isFriendTyping}
          room={room}
          isAdmin={isAdmin}
          onToggleMediaDrawer={() => setShowMediaDrawer((p) => !p)}
          onToggleSearch={() => setShowSearch((p) => !p)}
          onLogout={handleLogout}
          onLock={() => setIsUnlocked(false)}
          onBack={() => setMobileView('sidebar')}
          onOpenKeyModal={() => setShowRoomKeyModal(true)}
          hasKey={Boolean(roomCryptoKey)}
          keyFingerprint={keyFingerprint}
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

        {/* Message Feed */}
        <div
          className="flex-1 overflow-y-auto px-2.5 sm:px-8 md:px-12 py-3 sm:py-4 wa-chat-bg"
          onClick={() => {
            setContextMenu(null);
            if (!showStarredBar && starredMessages.length > 0) setShowStarredBar(true);
          }}
        >
          {filteredMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <div className="bg-[#182229] border border-[#222e35] rounded-2xl p-5 sm:p-6 max-w-sm shadow-xl">
                <p className="text-sm font-semibold text-[#e9edef] mb-1">Welcome to K_D ROOM!</p>
                <p className="text-xs text-[#8696a0] leading-relaxed">
                  Send a message, photo, voice note, or drop a file to start chatting with your friend.
                </p>
              </div>
            </div>
          ) : (
            filteredMessages.map((msg) => {
              const divider = formatDateDivider(msg.timestamp);
              const showDivider = divider !== lastDividerDate;
              if (showDivider) lastDividerDate = divider;

              return (
                <React.Fragment key={msg.id}>
                  {showDivider && (
                    <div className="flex justify-center my-2.5 sm:my-3">
                      <span className="bg-[#182229] border border-[#222e35] text-[10px] sm:text-[11px] font-medium text-[#8696a0] px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-lg uppercase tracking-wider shadow-xs">
                        {divider}
                      </span>
                    </div>
                  )}
                  <MessageBubble
                    message={msg}
                    currentUser={user}
                    onMediaClick={setLightboxMedia}
                    onContextMenu={handleContextMenu}
                    onReply={setReplyToMessage}
                    cryptoKey={roomCryptoKey}
                    keyFingerprint={keyFingerprint}
                  />
                </React.Fragment>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <ChatInput
          onSendMessage={handleEncryptedSendMessage}
          onFileSelect={setPendingFile}
          onAudioRecordSend={handleAudioRecordSend}
          onTyping={sendTyping}
          replyTo={replyToMessage}
          onCancelReply={() => setReplyToMessage(null)}
        />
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

      {/* End-to-End Encryption Room Key Prompt Modal */}
      {showRoomKeyModal && isAuthenticated && (
        <RoomKeyModal
          room={room}
          currentFingerprint={keyFingerprint}
          onSetKey={handleSetRoomKey}
          onClose={() => setShowRoomKeyModal(false)}
          isOptional={Boolean(roomCryptoKey)}
        />
      )}
    </div>
  );
}
