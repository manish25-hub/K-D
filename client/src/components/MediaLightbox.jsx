import React, { useEffect } from 'react';
import { X, Download, ZoomIn, ZoomOut } from 'lucide-react';

export function MediaLightbox({ media, onClose }) {
  const [zoom, setZoom] = React.useState(1);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!media) return null;

  const isImage = media.fileType === 'image' || media.type === 'image';
  const isVideo = media.fileType === 'video' || media.type === 'video';

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = media.fileUrl;
    a.download = media.fileName || 'download';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex flex-col justify-between backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Lightbox Header */}
      <div
        className="flex items-center justify-between px-6 py-4 text-[#e9edef] bg-black/40 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col">
          <span className="font-medium text-sm truncate max-w-md">{media.fileName || 'Media Preview'}</span>
          <span className="text-xs text-[#8696a0]">{media.sender ? `Sent by ${media.sender}` : ''}</span>
        </div>

        <div className="flex items-center gap-3">
          {isImage && (
            <>
              <button
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-[#aebac1] hover:text-white"
                title="Zoom Out"
              >
                <ZoomOut size={20} />
              </button>
              <button
                onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-[#aebac1] hover:text-white"
                title="Zoom In"
              >
                <ZoomIn size={20} />
              </button>
            </>
          )}

          <button
            onClick={handleDownload}
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-[#aebac1] hover:text-white"
            title="Download"
          >
            <Download size={20} />
          </button>

          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-[#aebac1] hover:text-white"
            title="Close"
          >
            <X size={22} />
          </button>
        </div>
      </div>

      {/* Lightbox Content */}
      <div
        className="flex-1 flex items-center justify-center p-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {isImage && (
          <img
            src={media.fileUrl}
            alt={media.fileName || 'Full preview'}
            style={{ transform: `scale(${zoom})`, transition: 'transform 0.15s ease' }}
            className="max-h-[85vh] max-w-[90vw] object-contain select-none rounded shadow-2xl"
          />
        )}
        {isVideo && (
          <video
            src={media.fileUrl}
            controls
            autoPlay
            className="max-h-[85vh] max-w-[90vw] rounded shadow-2xl"
          />
        )}
      </div>

      {/* Lightbox Footer (Caption) */}
      {media.text && (
        <div
          className="bg-black/60 px-6 py-3 text-center text-sm text-[#e9edef] z-10"
          onClick={(e) => e.stopPropagation()}
        >
          {media.text}
        </div>
      )}
    </div>
  );
}
