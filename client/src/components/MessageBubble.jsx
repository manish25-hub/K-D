import React, { useRef } from 'react';
import {
  Check, CheckCheck, Download, FileText, Star,
  FileSpreadsheet, FileArchive, FileCode, File, Ban,
  MoreVertical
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

export function MessageBubble({ message, currentUser, onMediaClick, onContextMenu }) {
  const isOut = message.sender === currentUser;
  const touchTimerRef = useRef(null);

  const handleContextMenu = (e) => {
    e.preventDefault();
    onContextMenu(e, message);
  };

  // Mobile long-press detection
  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    touchTimerRef.current = setTimeout(() => {
      onContextMenu({ clientX: touch.clientX, clientY: touch.clientY, preventDefault: () => {} }, message);
    }, 500);
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
  };

  const handleTouchMove = () => {
    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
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
    >
      <div className={`relative rounded-lg shadow-sm text-sm p-2 transition-colors ${
        isOut ? 'bg-[#005c4b] text-[#e9edef] rounded-tr-none bubble-out' : 'bg-[#202c33] text-[#e9edef] rounded-tl-none bubble-in'
      }`}>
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
            title="Options (Star, Delete)"
          >
            <MoreVertical size={14} />
          </button>
        </div>

        {/* Image */}
        {message.type === 'image' && (
          <div className="flex flex-col gap-1.5">
            <div onClick={() => onMediaClick?.(message)} className="relative overflow-hidden rounded-md cursor-pointer max-h-80 bg-black/20">
              <img src={message.fileUrl} alt={message.fileName || 'Image'} className="w-full h-auto object-cover max-h-72 hover:brightness-95 transition-all" loading="lazy" />
            </div>
            {message.text && <p className="px-1 text-sm whitespace-pre-wrap break-words">{message.text}</p>}
          </div>
        )}

        {/* Video */}
        {message.type === 'video' && (
          <div className="flex flex-col gap-1.5">
            <div className="rounded-md overflow-hidden bg-black max-h-80">
              <video src={message.fileUrl} controls className="w-full max-h-72 object-contain" />
            </div>
            {message.text && <p className="px-1 text-sm whitespace-pre-wrap break-words">{message.text}</p>}
          </div>
        )}

        {/* Audio */}
        {message.type === 'audio' && (
          <div className="flex flex-col gap-1">
            <AudioPlayer src={message.fileUrl} isOut={isOut} />
            {message.text && <p className="px-1 text-sm whitespace-pre-wrap break-words">{message.text}</p>}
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
            {message.text && <p className="px-1 text-sm whitespace-pre-wrap break-words">{message.text}</p>}
          </div>
        )}

        {/* Plain Text */}
        {message.type === 'text' && (
          <p className="whitespace-pre-wrap break-words px-1 pt-0.5 leading-relaxed text-[13.5px] sm:text-[14.2px]">{message.text}</p>
        )}

        {/* Timestamp, Star & Status */}
        <div className="flex items-center justify-end gap-1 mt-1 pl-4 text-[10px] sm:text-[11px] text-[#8696a0] select-none float-right">
          {message.isStarred && <Star size={11} className="text-yellow-400 fill-yellow-400" />}
          <span>{formatTime(message.timestamp)}</span>
          {isOut && (
            <span>
              {message.status === 'read' ? <CheckCheck size={15} className="text-[#53bdeb]" /> :
               message.status === 'delivered' ? <CheckCheck size={15} className="text-[#8696a0]" /> :
               <Check size={15} className="text-[#8696a0]" />}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
