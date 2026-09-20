import React, { useEffect, useRef } from 'react';
import { Star, Trash2, Copy, Download, Reply } from 'lucide-react';

export function ContextMenu({ x, y, message, currentUser, onClose, onDelete, onToggleStar, onCopyText, onReply }) {
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) onClose();
    };
    const handleEsc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('mousedown', handleClick);
    window.addEventListener('touchstart', handleClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleClick);
      window.removeEventListener('touchstart', handleClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  if (!message || message.isDeleted) return null;

  const isOut = message.sender === currentUser;

  // Position: ensure menu stays strictly within viewport on both desktop and mobile
  const style = {
    position: 'fixed',
    top: Math.max(12, Math.min(y, window.innerHeight - 210)),
    left: Math.max(12, Math.min(x, window.innerWidth - 190)),
    zIndex: 100
  };

  const handleDownload = () => {
    if (message.fileUrl) {
      const a = document.createElement('a');
      a.href = message.fileUrl;
      a.download = message.fileName || 'file';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    onClose();
  };

  return (
    <>
      {/* Dim backdrop on mobile */}
      <div
        className="fixed inset-0 z-50 bg-black/40 md:hidden"
        onClick={onClose}
      />

      <div
        ref={menuRef}
        style={style}
        className="bg-[#233138] border border-[#2a3942] rounded-xl shadow-2xl py-1.5 min-w-[180px] z-[100] animate-in fade-in zoom-in-95 duration-100"
      >
        {/* Reply */}
        <button
          onClick={() => { onReply?.(message); onClose(); }}
          className="w-full flex items-center gap-3 px-4 py-2.5 sm:py-2 text-sm text-[#e9edef] hover:bg-[#111b21] active:bg-[#111b21] transition-colors text-left"
        >
          <Reply size={16} className="text-[#00a884]" />
          <span>Reply</span>
        </button>

        {/* Star / Unstar */}
        <button
          onClick={() => { onToggleStar(message.id, !message.isStarred); onClose(); }}
          className="w-full flex items-center gap-3 px-4 py-2.5 sm:py-2 text-sm text-[#e9edef] hover:bg-[#111b21] active:bg-[#111b21] transition-colors text-left"
        >
          <Star size={16} className={message.isStarred ? 'text-yellow-400 fill-yellow-400' : 'text-[#8696a0]'} />
          <span>{message.isStarred ? 'Unstar Message' : 'Star Message'}</span>
        </button>

        {/* Copy text */}
        {message.type === 'text' && message.text && (
          <button
            onClick={() => {
              navigator.clipboard.writeText(message.text);
              onCopyText?.();
              onClose();
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 sm:py-2 text-sm text-[#e9edef] hover:bg-[#111b21] active:bg-[#111b21] transition-colors text-left"
          >
            <Copy size={16} className="text-[#8696a0]" />
            <span>Copy Text</span>
          </button>
        )}

        {/* Download */}
        {message.fileUrl && (
          <button
            onClick={handleDownload}
            className="w-full flex items-center gap-3 px-4 py-2.5 sm:py-2 text-sm text-[#e9edef] hover:bg-[#111b21] active:bg-[#111b21] transition-colors text-left"
          >
            <Download size={16} className="text-[#8696a0]" />
            <span>Download</span>
          </button>
        )}

        {/* Delete (only sender) */}
        {isOut && (
          <>
            <div className="border-t border-[#2a3942] my-1" />
            <button
              onClick={() => { onDelete(message); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 sm:py-2 text-sm text-red-400 hover:bg-[#111b21] active:bg-[#111b21] transition-colors text-left"
            >
              <Trash2 size={16} />
              <span>Delete Message</span>
            </button>
          </>
        )}
      </div>
    </>
  );
}
