import React, { useState, useRef, useEffect } from 'react';
import {
  Paperclip,
  Smile,
  Mic,
  Send,
  Image as ImageIcon,
  FileText,
  Music,
  Trash2,
  X
} from 'lucide-react';
import { useAudioRecorder } from '../hooks/useAudioRecorder';

const COMMON_EMOJIS = ['😊', '😂', '❤️', '👍', '🔥', '🎉', '🙏', '✨', '🙌', '😎', '😍', '👋', '💯', '🤔', '🚀', '👏', '🥳', '🤝'];

export function ChatInput({
  onSendMessage,
  onFileSelect,
  onAudioRecordSend,
  onTyping,
  replyTo,
  onCancelReply
}) {
  const [text, setText] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const [fileInputAccept, setFileInputAccept] = useState('*/*');

  const {
    isRecording,
    duration,
    startRecording,
    stopRecording,
    cancelRecording
  } = useAudioRecorder();

  // Focus input when replyTo changes
  useEffect(() => {
    if (replyTo && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [replyTo]);

  // Typing debounce
  useEffect(() => {
    if (text.length > 0) {
      onTyping(true);
      const timer = setTimeout(() => onTyping(false), 2000);
      return () => clearTimeout(timer);
    } else {
      onTyping(false);
    }
  }, [text, onTyping]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendMessage({
      text: trimmed,
      type: 'text',
      replyTo: replyTo ? {
        id: replyTo.id,
        sender: replyTo.sender,
        text: replyTo.text,
        type: replyTo.type,
        fileName: replyTo.fileName
      } : null,
      parentMessageId: replyTo?.id || null
    });
    setText('');
    setShowEmojiPicker(false);
    setShowAttachMenu(false);
    onCancelReply?.();
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextChange = (e) => {
    setText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const openFilePicker = (accept) => {
    setFileInputAccept(accept);
    setShowAttachMenu(false);
    setTimeout(() => {
      if (fileInputRef.current) {
        fileInputRef.current.accept = accept;
        fileInputRef.current.click();
      }
    }, 50);
  };

  const onFileInputChange = (e) => {
    const files = e.target.files;
    if (files && files[0]) {
      onFileSelect(files[0]);
    }
    e.target.value = '';
  };

  const handleFinishVoiceNote = async () => {
    const audioFile = await stopRecording();
    if (audioFile) {
      onAudioRecordSend(audioFile);
    }
  };

  const formatDuration = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="relative bg-[#202c33] border-t border-[#2a3942] flex flex-col">
      {/* Reply Context Preview Box */}
      {replyTo && (
        <div className="bg-[#1f2c34] px-3 sm:px-4 py-2 flex items-center justify-between border-l-4 border-[#00a884] border-b border-[#2a3942] animate-in slide-in-from-bottom-2 duration-150 shadow-inner">
          <div className="flex flex-col min-w-0 pr-2">
            <span className="font-semibold text-[#00a884] text-xs truncate">
              Replying to {replyTo.sender}
            </span>
            <span className="text-[#8696a0] text-xs truncate mt-0.5">
              {replyTo.type === 'image' ? '📷 Photo' :
               replyTo.type === 'video' ? '📹 Video' :
               replyTo.type === 'audio' ? '🎵 Voice message' :
               replyTo.type === 'file' ? `📄 ${replyTo.fileName || 'Document'}` :
               replyTo.text || 'Message'}
            </span>
          </div>
          <button
            onClick={onCancelReply}
            className="p-1.5 hover:bg-[#111b21] active:bg-[#111b21] rounded-full text-[#8696a0] hover:text-[#e9edef] transition-colors shrink-0"
            title="Cancel reply"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="px-2.5 sm:px-4 py-2 sm:py-2.5 flex items-end gap-1.5 sm:gap-2">
        {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={onFileInputChange}
        className="hidden"
      />

      {/* Attachment Popover Menu - responsive positioning */}
      {showAttachMenu && (
        <div className="absolute bottom-14 sm:bottom-16 left-2 sm:left-12 bg-[#233138] rounded-2xl p-2 sm:p-2.5 shadow-2xl border border-[#2a3942] flex flex-col gap-1 z-30 animate-in fade-in slide-in-from-bottom-2 duration-150 w-56 sm:w-auto">
          <button
            onClick={() => openFilePicker('image/*,video/*')}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[#111b21] active:bg-[#111b21] transition-colors text-left text-sm text-[#e9edef]"
          >
            <div className="w-8 h-8 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
              <ImageIcon size={18} />
            </div>
            <span>Photos & Videos</span>
          </button>

          <button
            onClick={() => openFilePicker('*/*')}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[#111b21] active:bg-[#111b21] transition-colors text-left text-sm text-[#e9edef]"
          >
            <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <span>Document / File</span>
          </button>

          <button
            onClick={() => openFilePicker('audio/*')}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[#111b21] active:bg-[#111b21] transition-colors text-left text-sm text-[#e9edef]"
          >
            <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Music size={18} />
            </div>
            <span>Audio File</span>
          </button>
        </div>
      )}

      {/* Emoji Quick Picker - responsive width */}
      {showEmojiPicker && (
        <div className="absolute bottom-14 sm:bottom-16 left-2 right-2 sm:right-auto sm:left-4 bg-[#233138] rounded-2xl p-3 shadow-2xl border border-[#2a3942] z-30 animate-in fade-in slide-in-from-bottom-2 duration-150 max-w-sm">
          <div className="grid grid-cols-6 gap-1.5 sm:gap-2 text-2xl text-center">
            {COMMON_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  setText((prev) => prev + emoji);
                  setShowEmojiPicker(false);
                  if (textareaRef.current) textareaRef.current.focus();
                }}
                className="p-1.5 hover:bg-[#111b21] active:bg-[#111b21] rounded-lg transition-transform active:scale-125"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* When recording voice note: replace input bar */}
      {isRecording ? (
        <div className="flex-1 flex items-center justify-between bg-[#111b21] rounded-xl px-3 sm:px-4 py-2 border border-red-500/40 animate-pulse">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-500 animate-ping" />
            <span className="text-red-400 text-xs sm:text-sm font-mono font-medium">
              Recording: {formatDuration(duration)}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={cancelRecording}
              className="p-2 text-[#8696a0] hover:text-red-400 transition-colors"
              title="Cancel recording"
            >
              <Trash2 size={18} />
            </button>
            <button
              onClick={handleFinishVoiceNote}
              className="p-2 bg-[#00a884] text-white rounded-full hover:bg-[#029071] transition-colors active:scale-95"
              title="Send voice note"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Action buttons: Emojis & Attachment */}
          <div className="flex items-center gap-0.5 sm:gap-1 text-[#8696a0] pb-1">
            <button
              onClick={() => {
                setShowEmojiPicker((prev) => !prev);
                setShowAttachMenu(false);
              }}
              className="p-1.5 sm:p-2 hover:text-[#e9edef] rounded-full hover:bg-[#111b21]/50 active:bg-[#111b21]/70 transition-colors"
              title="Emojis"
            >
              <Smile size={21} />
            </button>

            <button
              onClick={() => {
                setShowAttachMenu((prev) => !prev);
                setShowEmojiPicker(false);
              }}
              className={`p-1.5 sm:p-2 hover:text-[#e9edef] rounded-full hover:bg-[#111b21]/50 active:bg-[#111b21]/70 transition-colors ${
                showAttachMenu ? 'text-[#00a884]' : ''
              }`}
              title="Attach File"
            >
              <Paperclip size={21} className="rotate-45" />
            </button>
          </div>

          {/* Text Input - 16px font on mobile prevents iOS safari auto-zoom */}
          <div className="flex-1 bg-[#2a3942] rounded-xl px-3 sm:px-4 py-1.5 sm:py-2 flex items-center min-w-0">
            <textarea
              ref={textareaRef}
              rows={1}
              value={text}
              onChange={handleTextChange}
              onKeyDown={handleKeyDown}
              placeholder="Type a message"
              className="w-full bg-transparent text-base sm:text-sm text-[#e9edef] placeholder-[#8696a0] focus:outline-none resize-none leading-relaxed max-h-24 sm:max-h-28"
            />
          </div>

          {/* Send Button or Voice Note Mic */}
          <div className="pb-0.5">
            {text.trim().length > 0 ? (
              <button
                onClick={handleSend}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#00a884] text-white flex items-center justify-center hover:bg-[#029071] active:scale-95 transition-all shadow-md shrink-0"
                title="Send message"
              >
                <Send size={17} className="ml-0.5" />
              </button>
            ) : (
              <button
                onClick={startRecording}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full text-[#8696a0] hover:text-[#e9edef] hover:bg-[#111b21]/50 active:bg-[#111b21]/70 flex items-center justify-center transition-all shrink-0"
                title="Record voice note"
              >
                <Mic size={21} />
              </button>
            )}
          </div>
        </>
      )}
      </div>
    </div>
  );
}
