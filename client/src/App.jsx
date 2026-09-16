import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from './hooks/useSocket';
import { Sidebar } from './components/Sidebar';
import { ChatHeader } from './components/ChatHeader';
import { MessageBubble } from './components/MessageBubble';
import { ChatInput } from './components/ChatInput';
import { FilePreviewModal } from './components/FilePreviewModal';
import { MediaLightbox } from './components/MediaLightbox';
import { MediaDrawer } from './components/MediaDrawer';
import { JoinModal } from './components/JoinModal';
import { formatDateDivider } from './utils/formatters';
import { UploadCloud, Search, X } from 'lucide-react';

export default function App() {
  // Read query params if any
  const queryParams = new URLSearchParams(window.location.search);
  const roomParam = queryParams.get('room');

  const [user, setUser] = useState(() => localStorage.getItem('wa_chat_user') || '');
  const [room, setRoom] = useState(() => roomParam || localStorage.getItem('wa_chat_room') || 'friends-chat');
  const [isJoined, setIsJoined] = useState(() => Boolean(localStorage.getItem('wa_chat_user')));

  const [pendingFile, setPendingFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState(null);
  const [showMediaDrawer, setShowMediaDrawer] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Search filter
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const messagesEndRef = useRef(null);

  // Socket hook
  const {
    messages,
    roomUsers,
    typingUsers,
    sendMessage,
    sendTyping,
    markRead,
    deleteMessage
  } = useSocket(isJoined ? room : null, isJoined ? user : null);

  // Sync URL with room
  useEffect(() => {
    if (room) {
      const url = new URL(window.location);
      url.searchParams.set('room', room);
      window.history.replaceState({}, '', url);
      localStorage.setItem('wa_chat_room', room);
    }
  }, [room]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleJoin = ({ name, room: selectedRoom }) => {
    setUser(name);
    setRoom(selectedRoom);
    localStorage.setItem('wa_chat_user', name);
    localStorage.setItem('wa_chat_room', selectedRoom);
    setIsJoined(true);
  };

  const handleChangeUserName = (newName) => {
    setUser(newName);
    localStorage.setItem('wa_chat_user', newName);
  };

  const handleChangeRoom = (newRoom) => {
    setRoom(newRoom);
    localStorage.setItem('wa_chat_room', newRoom);
  };

  // Upload file to server and emit socket message
  const handleUploadAndSend = async (file, caption = '') => {
    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      if (!res.ok) throw new Error('File upload failed');

      const data = await res.json();

      sendMessage({
        text: caption,
        type: data.fileType,
        fileUrl: data.fileUrl,
        fileName: data.fileName,
        fileSize: data.fileSize
      });

      setPendingFile(null);
    } catch (err) {
      console.error('Upload error:', err);
      alert('Failed to upload file. Please ensure server is running.');
    } finally {
      setIsUploading(false);
    }
  };

  // Voice note upload & send
  const handleAudioRecordSend = async (audioFile) => {
    await handleUploadAndSend(audioFile, '');
  };

  // Drag & drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setPendingFile(e.dataTransfer.files[0]);
    }
  };

  // Determine other friend in room
  const otherUsers = roomUsers.filter((u) => u.name !== user);
  const activeFriendName = otherUsers.length > 0 ? otherUsers[0].name : 'Friend';
  const isFriendOnline = otherUsers.length > 0;
  const isFriendTyping = typingUsers.some((u) => u !== user);

  // Filter messages by search if active
  const filteredMessages = searchQuery.trim()
    ? messages.filter(
        (m) =>
          (m.text && m.text.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (m.fileName && m.fileName.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : messages;

  // Group messages by date for dividers
  let lastDividerDate = '';

  if (!isJoined) {
    return <JoinModal initialRoom={room} onJoin={handleJoin} />;
  }

  return (
    <div
      className="flex h-screen w-screen bg-[#0c1317] overflow-hidden select-none"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag & Drop Fullscreen Highlight Overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-40 bg-[#00a884]/20 backdrop-blur-xs border-4 border-dashed border-[#00a884] flex flex-col items-center justify-center pointer-events-none animate-in fade-in">
          <UploadCloud size={64} className="text-[#00a884] mb-3 animate-bounce" />
          <p className="text-lg font-bold text-white shadow-sm">Drop file here to send to {activeFriendName}</p>
          <p className="text-xs text-white/80 mt-1">Photos, videos, audio, and documents supported</p>
        </div>
      )}

      {/* WhatsApp Sidebar */}
      <Sidebar
        currentUser={user}
        onChangeUserName={handleChangeUserName}
        room={room}
        onChangeRoom={handleChangeRoom}
        roomUsers={roomUsers}
        lastMessage={messages[messages.length - 1]}
        activeFriendName={activeFriendName}
        isFriendOnline={isFriendOnline}
      />

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col h-full bg-[#0b141a] relative min-w-0">
        <ChatHeader
          friendName={activeFriendName}
          isFriendOnline={isFriendOnline}
          isFriendTyping={isFriendTyping}
          room={room}
          onToggleMediaDrawer={() => setShowMediaDrawer((prev) => !prev)}
          onToggleSearch={() => setShowSearch((prev) => !prev)}
        />

        {/* Message Search Bar */}
        {showSearch && (
          <div className="bg-[#111b21] px-4 py-2 border-b border-[#222e35] flex items-center gap-2 z-10 animate-in slide-in-from-top-2">
            <Search size={16} className="text-[#8696a0]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search in chat..."
              autoFocus
              className="flex-1 bg-transparent text-xs text-[#e9edef] placeholder-[#8696a0] focus:outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-[#8696a0] hover:text-[#e9edef]">
                <X size={15} />
              </button>
            )}
          </div>
        )}

        {/* Messages Feed with WhatsApp Doodle Background */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-12 py-4 wa-chat-bg">
          {filteredMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <div className="bg-[#182229] border border-[#222e35] rounded-2xl p-6 max-w-sm shadow-xl">
                <p className="text-sm font-semibold text-[#e9edef] mb-1">
                  Welcome to {room}!
                </p>
                <p className="text-xs text-[#8696a0] leading-relaxed">
                  Send a message, photo, voice note, or drop a document to start the conversation with your friend.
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
                    <div className="flex justify-center my-3">
                      <span className="bg-[#182229] border border-[#222e35] text-[11px] font-medium text-[#8696a0] px-3 py-1 rounded-lg uppercase tracking-wider shadow-xs">
                        {divider}
                      </span>
                    </div>
                  )}

                  <MessageBubble
                    message={msg}
                    currentUser={user}
                    onMediaClick={setLightboxMedia}
                    onDelete={deleteMessage}
                  />
                </React.Fragment>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Bar */}
        <ChatInput
          onSendMessage={sendMessage}
          onFileSelect={setPendingFile}
          onAudioRecordSend={handleAudioRecordSend}
          onTyping={sendTyping}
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

      {/* File Pre-send Preview Modal */}
      {pendingFile && (
        <FilePreviewModal
          file={pendingFile}
          isUploading={isUploading}
          onSend={handleUploadAndSend}
          onCancel={() => setPendingFile(null)}
        />
      )}

      {/* Media Fullscreen Lightbox */}
      {lightboxMedia && (
        <MediaLightbox
          media={lightboxMedia}
          onClose={() => setLightboxMedia(null)}
        />
      )}
    </div>
  );
}
