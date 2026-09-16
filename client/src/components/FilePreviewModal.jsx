import React, { useState, useEffect } from 'react';
import { X, Send, FileText, Film, Music, Image as ImageIcon, Loader2 } from 'lucide-react';
import { formatFileSize } from '../utils/formatters';

export function FilePreviewModal({ file, onSend, onCancel, isUploading }) {
  const [caption, setCaption] = useState('');
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (!file) return;

    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file]);

  if (!file) return null;

  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const isAudio = file.type.startsWith('audio/');

  const handleSend = () => {
    onSend(file, caption.trim());
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#111b21] border border-[#202c33] w-full max-w-xl rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#202c33]">
          <div className="flex items-center gap-2 text-sm font-medium text-[#e9edef]">
            {isImage && <ImageIcon size={18} className="text-[#00a884]" />}
            {isVideo && <Film size={18} className="text-[#00a884]" />}
            {isAudio && <Music size={18} className="text-[#00a884]" />}
            {!isImage && !isVideo && !isAudio && <FileText size={18} className="text-[#00a884]" />}
            <span>Preview Attachment</span>
          </div>

          <button
            onClick={onCancel}
            disabled={isUploading}
            className="p-1.5 rounded-full hover:bg-[#202c33] text-[#8696a0] hover:text-[#e9edef] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Preview Container */}
        <div className="flex-1 bg-[#0b141a] flex items-center justify-center p-6 min-h-[260px] max-h-[50vh] overflow-auto">
          {isImage && previewUrl && (
            <img
              src={previewUrl}
              alt="Preview"
              className="max-h-full max-w-full object-contain rounded-lg shadow-md"
            />
          )}

          {isVideo && previewUrl && (
            <video
              src={previewUrl}
              controls
              className="max-h-full max-w-full rounded-lg shadow-md"
            />
          )}

          {(isAudio || (!isImage && !isVideo)) && (
            <div className="flex flex-col items-center justify-center gap-3 p-6 bg-[#202c33]/60 rounded-xl border border-[#2a3942] w-full max-w-sm text-center">
              {isAudio ? (
                <div className="w-16 h-16 rounded-full bg-[#00a884]/20 flex items-center justify-center text-[#00a884]">
                  <Music size={32} />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400">
                  <FileText size={32} />
                </div>
              )}
              <div className="w-full">
                <p className="text-sm font-medium text-[#e9edef] truncate px-2">{file.name}</p>
                <p className="text-xs text-[#8696a0] mt-0.5">{formatFileSize(file.size)}</p>
              </div>
            </div>
          )}
        </div>

        {/* Caption Input & Send Footer */}
        <div className="p-4 bg-[#202c33] flex items-center gap-3 border-t border-[#2a3942]">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isUploading}
            placeholder="Add a caption..."
            autoFocus
            className="flex-1 bg-[#2a3942] text-[#e9edef] placeholder-[#8696a0] text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#00a884]"
          />

          <button
            onClick={handleSend}
            disabled={isUploading}
            className="w-11 h-11 rounded-full bg-[#00a884] text-white flex items-center justify-center hover:bg-[#029071] active:scale-95 transition-all shadow-md shrink-0 disabled:opacity-60"
            title="Send"
          >
            {isUploading ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <Send size={19} className="ml-0.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
