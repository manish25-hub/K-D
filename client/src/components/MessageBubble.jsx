import React, { useRef, useState } from 'react';
import {
  Check, CheckCheck, Clock, Download, FileText, Star,
  FileSpreadsheet, FileArchive, FileCode, File, Ban,
  MoreVertical, Reply, AlertCircle, RotateCw
} from 'lucide-react';
import { formatTime, formatFileSize } from '../utils/formatters';
import { AudioPlayer } from './AudioPlayer';

function getFileIcon(fileName = '') {
  const ext = fileName.split('.').pop().toLowerCase();
  if (['pdf'].includes(ext)) return <FileText size={28} className="text-red-400" />;
  if (['xls', 'xlsx', 'csv'].includes(ext)) return <FileSpreadsheet size={28} className="text-emerald-400" />;
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return <FileArchive size={28} className="text-amber-400" />;
  if (['js', 'ts', 'jsx', 'tsx', 'html', 'css', 'json', 'py', 'java', 'c', 'cpp'].includes(ext))
    return <FileCode size={28} className="text-blue-400" />;
  return <File size={28} className="text-purple-400" />;
}

function formatDisplayText(raw) {
  if (!raw) return '';
  if (raw === '[Encrypted Message - Key Mismatch]') {
    return '(Encrypted test message)';
  }
  // If string contains multi-byte Unicode / emojis, it is valid plain text
  if (typeof raw === 'string' && /[^\x00-\x7F]/.test(raw)) {
    return raw;
  }
  if (typeof raw === 'string' && !raw.includes(' ') && raw.length >= 28 && /^[A-Za-z0-9+/]+={0,2}$/.test(raw)) {
    return '(Encrypted test message)';
  }
  return raw;
}

export function MessageBubble({ message, currentUser, onMediaClick, onContextMenu, onReply, onRetry }) {
  const isOut = Boolean(currentUser && message.sender && String(message.sender).trim().toLowerCase() === String(currentUser).trim().toLowerCase());
  const displayText = formatDisplayText(message.text);
  const replyDisplayText = formatDisplayText(message.replyTo?.text);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const touchTimerRef = useRef(null);
  const THRESHOLD = 50;

  const handleContextMenu = (e) => {
    e.preventDefault();
    onContextMenu(e, message);
  };

  // Mobile touch handlers for swipe-to-reply and long-press
  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };

    touchTimerRef.current = setTimeout(() => {
      onContextMenu({ clientX: touch.clientX, clientY: touch.clientY, preventDefault: () => {} }, message);
    }, 450);
  };

  const handleTouchMove = (e) => {
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;

    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    }

    // Only allow swipe right when horizontal drag is dominant
    if (dx > 0 && dx > Math.abs(dy)) {
      const clamped = Math.min(dx * 0.75, 75);
      setDragOffset(clamped);
      setIsDragging(true);
    }
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    if (dragOffset >= THRESHOLD) {
      onReply?.(message);
      if (navigator.vibrate) navigator.vibrate(35);
    }
    setDragOffset(0);
    setIsDragging(false);
  };

  // Desktop mouse drag support for swipe-to-reply
  const handleMouseDown = (e) => {
    if (e.button !== 0) return; // left click only
    const startX = e.clientX;
    let currentOffset = 0;

    const onMouseMove = (moveEvent) => {
      const dx = moveEvent.clientX - startX;
      if (dx > 5) {
        currentOffset = Math.min(dx * 0.65, 75);
        setDragOffset(currentOffset);
        setIsDragging(true);
      }
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (currentOffset >= THRESHOLD) {
        onReply?.(message);
      }
      setDragOffset(0);
      setIsDragging(false);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleDropdownClick = (e) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    onContextMenu({ clientX: rect.right, clientY: rect.bottom, preventDefault: () => {} }, message);
  };

  const handleDownload = (e) => {
    e.stopPropagation();
    const a = document.createElement('a');
    a.href = message.fileUrl;
    a.download = message.fileName || 'file';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // ── Deleted tombstone ──
  if (message.isDeleted) {
    return (
      <div className={`flex flex-col mb-1.5 max-w-[90%] sm:max-w-[70%] md:max-w-[60%] ${isOut ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
        <div className={`relative rounded-lg shadow-sm text-sm px-3 py-2 ${
          isOut ? 'bg-[#005c4b]/40 rounded-tr-none bubble-out' : 'bg-[#202c33]/40 rounded-tl-none bubble-in'
        }`}>
          {!isOut && <div className="font-semibold text-xs mb-1 text-[#53bdeb]/60 tracking-wide">{message.sender}</div>}
          <div className="flex items-center gap-2 text-[#8696a0] italic text-[12.5px] sm:text-[13px]">
            <Ban size={14} className="shrink-0" />
            <span>This message was deleted</span>
          </div>
          <div className="flex items-center justify-end gap-1 mt-1 text-[10px] sm:text-[11px] text-[#8696a0]/60 select-none">
            <span>{formatTime(message.timestamp)}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id={`msg-${message.id}`}
      className={`group relative flex flex-col mb-1.5 max-w-[90%] sm:max-w-[70%] md:max-w-[60%] select-none touch-no-select ${
        isOut ? 'ml-auto items-end' : 'mr-auto items-start'
      }`}
      onContextMenu={handleContextMenu}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchMove}
      onMouseDown={handleMouseDown}
    >
      {/* Floating Reply Icon indicator that emerges as user drags/swipes right */}
      <div
        style={{
          opacity: Math.min(dragOffset / (THRESHOLD * 0.7), 1),
          transform: `scale(${Math.min(0.5 + (dragOffset / THRESHOLD) * 0.5, 1.15)})`,
          transition: isDragging ? 'none' : 'opacity 0.2s, transform 0.2s'
        }}
        className={`absolute -left-10 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center pointer-events-none shadow-md z-10 ${
          dragOffset >= THRESHOLD ? 'bg-[#00a884] text-white ring-2 ring-emerald-400/50' : 'bg-[#202c33] text-[#8696a0]'
        }`}
      >
        <Reply size={15} />
      </div>

      <div
        style={{
          transform: `translateX(${dragOffset}px)`,
          transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.2, 0, 0, 1)'
        }}
        className={`relative rounded-lg shadow-sm text-sm p-2 transition-colors cursor-grab active:cursor-grabbing ${
          isOut ? 'bg-[#005c4b] text-[#e9edef] rounded-tr-none bubble-out' : 'bg-[#202c33] text-[#e9edef] rounded-tl-none bubble-in'
        }`}
      >
        {/* Sender and menu button row */}
        <div className="flex items-center justify-between gap-2 mb-0.5">
          {!isOut ? (
            <span className="font-semibold text-xs text-[#53bdeb] tracking-wide truncate">
              {message.sender}
            </span>
          ) : <span />}

          {/* Quick action button for context menu (accessible on mobile) */}
          <button
            onClick={handleDropdownClick}
            className="opacity-60 sm:opacity-0 group-hover:opacity-100 p-0.5 -mr-0.5 -mt-0.5 text-[#8696a0] hover:text-[#e9edef] rounded transition-opacity"
            title="Options (Reply, Star, Delete)"
          >
            <MoreVertical size={14} />
          </button>
        </div>

        {/* WhatsApp Quoted Reply Preview */}
        {message.replyTo && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              const targetEl = document.getElementById(`msg-${message.replyTo.id}`);
              if (targetEl) {
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                targetEl.classList.add('ring-2', 'ring-[#00a884]');
                setTimeout(() => targetEl.classList.remove('ring-2', 'ring-[#00a884]'), 1200);
              }
            }}
            className={`mb-1.5 p-2 rounded-md border-l-4 cursor-pointer text-xs select-none transition-all hover:brightness-110 active:opacity-80 shadow-sm ${
              isOut
                ? 'bg-[#025142] border-[#25d366] text-[#e9edef]'
                : 'bg-[#182229] border-[#00a884] text-[#e9edef]'
            }`}
            title="Click to jump to original message"
          >
            <div className="font-semibold text-[11px] text-[#25d366] truncate">
              {message.replyTo.sender || 'Original Message'}
            </div>
            <div className="text-[#8696a0] text-[11px] truncate mt-0.5">
              {message.replyTo.type === 'image' ? '📷 Photo' :
               message.replyTo.type === 'video' ? '📹 Video' :
               message.replyTo.type === 'audio' ? '🎵 Voice message' :
               message.replyTo.type === 'file' ? `📄 ${message.replyTo.fileName || 'Document'}` :
               replyDisplayText || message.replyTo.text || 'Message'}
            </div>
          </div>
        )}

        {/* Image */}
        {message.type === 'image' && (
          <div className="flex flex-col gap-1.5">
            <div onClick={() => onMediaClick?.(message)} className="relative overflow-hidden rounded-md cursor-pointer max-h-80 bg-black/20">
              <img src={message.fileUrl} alt={message.fileName || 'Image'} className="w-full h-auto object-cover max-h-72 hover:brightness-95 transition-all" loading="lazy" />
            </div>
            {displayText && (
              <p className="px-1 text-sm whitespace-pre-wrap break-words">{displayText}</p>
            )}
          </div>
        )}

        {/* Video */}
        {message.type === 'video' && (
          <div className="flex flex-col gap-1.5">
            <div className="rounded-md overflow-hidden bg-black max-h-80">
              <video src={message.fileUrl} controls className="w-full max-h-72 object-contain" />
            </div>
            {displayText && (
              <p className="px-1 text-sm whitespace-pre-wrap break-words">{displayText}</p>
            )}
          </div>
        )}

        {/* Audio */}
        {message.type === 'audio' && (
          <div className="flex flex-col gap-1">
            <AudioPlayer src={message.fileUrl} isOut={isOut} />
            {displayText && (
              <p className="px-1 text-sm whitespace-pre-wrap break-words">{displayText}</p>
            )}
          </div>
        )}

        {/* File/Document */}
        {message.type === 'file' && (
          <div className="flex flex-col gap-2 min-w-[200px] sm:min-w-[230px]">
            <div onClick={handleDownload}
              className={`flex items-center gap-2.5 sm:gap-3 p-2.5 rounded-md cursor-pointer transition-colors ${
                isOut ? 'bg-[#025142] hover:bg-[#024337]' : 'bg-[#182229] hover:bg-[#151d23]'
              }`}>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-black/20 flex items-center justify-center shrink-0">
                {getFileIcon(message.fileName)}
              </div>
              <div className="flex-1 min-w-0 pr-1">
                <p className="font-medium text-xs text-[#e9edef] truncate">{message.fileName}</p>
                <p className="text-[10px] sm:text-[11px] text-[#8696a0] mt-0.5">{formatFileSize(message.fileSize)}</p>
              </div>
              <button onClick={handleDownload} className="p-1.5 rounded-full hover:bg-black/20 text-[#8696a0] hover:text-[#e9edef] transition-colors shrink-0">
                <Download size={16} />
              </button>
            </div>
            {displayText && (
              <p className="px-1 text-sm whitespace-pre-wrap break-words">{displayText}</p>
            )}
          </div>
        )}

        {/* Plain Text */}
        {message.type === 'text' && (
          <p className="whitespace-pre-wrap break-words px-1 pt-0.5 leading-relaxed text-[13.5px] sm:text-[14.2px]">{displayText}</p>
        )}

        {/* Failed to send error indicator banner */}
        {isOut && message.status === 'error' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (typeof onRetry === 'function') {
                onRetry(message);
              }
            }}
            className="flex items-center gap-1.5 mt-2 px-2.5 py-1.5 rounded-lg bg-rose-950/40 border border-rose-500/40 text-rose-300 hover:text-white hover:bg-rose-900/50 transition-all text-[11px] font-medium cursor-pointer w-full text-left shadow-sm group select-none"
            title="Failed to send. Tap to retry"
          >
            <AlertCircle size={13} className="text-rose-400 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="flex-1 font-medium">Failed to send. Tap to retry</span>
            <RotateCw size={12} className="text-rose-400 shrink-0 group-hover:rotate-180 transition-transform duration-300" />
          </button>
        )}

        {/* Timestamp, Star & Status */}
        <div className="flex items-center justify-end gap-1 mt-1 pl-4 text-[10px] sm:text-[11px] text-[#8696a0] select-none float-right">
          {message.isStarred && <Star size={11} className="text-yellow-400 fill-yellow-400" />}
          <span>{formatTime(message.timestamp)}</span>
          {isOut && (
            <span>
              {message.status === 'error' ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof onRetry === 'function') {
                      onRetry(message);
                    }
                  }}
                  className="inline-flex items-center cursor-pointer text-rose-400 hover:text-rose-300 transition-colors"
                  title="Failed to send. Tap to retry"
                >
                  <AlertCircle size={13} />
                </button>
              ) : message.status === 'pending' ? (
                <Clock size={12} className="text-[#8696a0] animate-pulse" />
              ) : message.status === 'read' ? (
                <CheckCheck size={15} className="text-[#53bdeb]" />
              ) : message.status === 'delivered' ? (
                <CheckCheck size={15} className="text-[#8696a0]" />
              ) : (
                <Check size={15} className="text-[#8696a0]" />
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
