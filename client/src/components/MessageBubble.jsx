import React, { useState } from 'react';
import {
  Check,
  CheckCheck,
  Download,
  FileText,
  Trash2,
  FileSpreadsheet,
  FileArchive,
  FileCode,
  File
} from 'lucide-react';
import { formatTime, formatFileSize, getAvatarColor } from '../utils/formatters';
import { AudioPlayer } from './AudioPlayer';

function getFileIcon(fileName = '') {
  const ext = fileName.split('.').pop().toLowerCase();
  if (['pdf'].includes(ext)) {
    return <FileText size={28} className="text-red-400" />;
  }
  if (['xls', 'xlsx', 'csv'].includes(ext)) {
    return <FileSpreadsheet size={28} className="text-emerald-400" />;
  }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return <FileArchive size={28} className="text-amber-400" />;
  }
  if (['js', 'ts', 'jsx', 'tsx', 'html', 'css', 'json', 'py', 'java', 'c', 'cpp'].includes(ext)) {
    return <FileCode size={28} className="text-blue-400" />;
  }
  return <File size={28} className="text-purple-400" />;
}

export function MessageBubble({
  message,
  currentUser,
  onMediaClick,
  onDelete
}) {
  const [showMenu, setShowMenu] = useState(false);
  const isOut = message.sender === currentUser;

  const handleDownload = (e) => {
    e.stopPropagation();
    const a = document.createElement('a');
    a.href = message.fileUrl;
    a.download = message.fileName || 'file';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className={`group relative flex flex-col mb-1.5 max-w-[85%] sm:max-w-[70%] md:max-w-[60%] select-text ${
        isOut ? 'ml-auto items-end' : 'mr-auto items-start'
      }`}
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => setShowMenu(false)}
    >
      <div
        className={`relative rounded-lg shadow-sm text-sm p-2 transition-colors ${
          isOut
            ? 'bg-[#005c4b] text-[#e9edef] rounded-tr-none bubble-out'
            : 'bg-[#202c33] text-[#e9edef] rounded-tl-none bubble-in'
        }`}
      >
        {/* Incoming sender name header */}
        {!isOut && (
          <div className="font-semibold text-xs mb-1 text-[#53bdeb] tracking-wide">
            {message.sender}
          </div>
        )}

        {/* 1. Image Message */}
        {message.type === 'image' && (
          <div className="flex flex-col gap-1.5">
            <div
              onClick={() => onMediaClick && onMediaClick(message)}
              className="relative overflow-hidden rounded-md cursor-pointer group/img max-h-80 bg-black/20"
            >
              <img
                src={message.fileUrl}
                alt={message.fileName || 'Image'}
                className="w-full h-auto object-cover max-h-72 hover:brightness-95 transition-all"
                loading="lazy"
              />
            </div>
            {message.text && (
              <p className="px-1 text-sm whitespace-pre-wrap break-words">{message.text}</p>
            )}
          </div>
        )}

        {/* 2. Video Message */}
        {message.type === 'video' && (
          <div className="flex flex-col gap-1.5">
            <div className="rounded-md overflow-hidden bg-black max-h-80">
              <video
                src={message.fileUrl}
                controls
                className="w-full max-h-72 object-contain"
              />
            </div>
            {message.text && (
              <p className="px-1 text-sm whitespace-pre-wrap break-words">{message.text}</p>
            )}
          </div>
        )}

        {/* 3. Audio / Voice Note Message */}
        {message.type === 'audio' && (
          <div className="flex flex-col gap-1">
            <AudioPlayer src={message.fileUrl} isOut={isOut} />
            {message.text && (
              <p className="px-1 text-sm whitespace-pre-wrap break-words">{message.text}</p>
            )}
          </div>
        )}

        {/* 4. Document / Generic File Message */}
        {message.type === 'file' && (
          <div className="flex flex-col gap-2 min-w-[220px]">
            <div
              onClick={handleDownload}
              className={`flex items-center gap-3 p-2.5 rounded-md cursor-pointer transition-colors ${
                isOut ? 'bg-[#025142] hover:bg-[#024337]' : 'bg-[#182229] hover:bg-[#151d23]'
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-black/20 flex items-center justify-center shrink-0">
                {getFileIcon(message.fileName)}
              </div>
              <div className="flex-1 min-w-0 pr-1">
                <p className="font-medium text-xs text-[#e9edef] truncate">{message.fileName}</p>
                <p className="text-[11px] text-[#8696a0] mt-0.5">{formatFileSize(message.fileSize)}</p>
              </div>
              <button
                onClick={handleDownload}
                className="p-1.5 rounded-full hover:bg-black/20 text-[#8696a0] hover:text-[#e9edef] transition-colors shrink-0"
                title="Download"
              >
                <Download size={17} />
              </button>
            </div>
            {message.text && (
              <p className="px-1 text-sm whitespace-pre-wrap break-words">{message.text}</p>
            )}
          </div>
        )}

        {/* 5. Plain Text Message */}
        {message.type === 'text' && (
          <p className="whitespace-pre-wrap break-words px-1 pt-0.5 leading-relaxed text-[14.2px]">
            {message.text}
          </p>
        )}

        {/* Timestamp & Status Indicator (Bottom right) */}
        <div className="flex items-center justify-end gap-1 mt-1 pl-4 text-[11px] text-[#8696a0] select-none float-right">
          <span>{formatTime(message.timestamp)}</span>
          {isOut && (
            <span>
              {message.status === 'read' ? (
                <CheckCheck size={16} className="text-[#53bdeb]" />
              ) : message.status === 'delivered' ? (
                <CheckCheck size={16} className="text-[#8696a0]" />
              ) : (
                <Check size={16} className="text-[#8696a0]" />
              )}
            </span>
          )}
        </div>
      </div>

      {/* Hover Action Menu (Delete) */}
      {showMenu && onDelete && (
        <button
          onClick={() => onDelete(message.id)}
          className={`absolute top-1 ${
            isOut ? '-left-7' : '-right-7'
          } p-1 text-[#8696a0] hover:text-red-400 hover:bg-[#202c33] rounded transition-colors`}
          title="Delete message"
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  );
}
