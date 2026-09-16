import React, { useState } from 'react';
import { X, Film, Music, FileText, Download } from 'lucide-react';
import { formatFileSize, formatTime } from '../utils/formatters';

export function MediaDrawer({ messages, onClose, onMediaClick }) {
  const [tab, setTab] = useState('media'); // 'media' | 'docs' | 'audio'

  const mediaList = messages.filter((m) => !m.isDeleted && (m.type === 'image' || m.type === 'video'));
  const docsList = messages.filter((m) => !m.isDeleted && m.type === 'file');
  const audioList = messages.filter((m) => !m.isDeleted && m.type === 'audio');

  return (
    <>
      {/* Backdrop for mobile */}
      <div
        className="fixed inset-0 bg-black/60 z-30 md:hidden backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="fixed md:static inset-y-0 right-0 w-full sm:w-80 md:w-96 bg-[#111b21] border-l border-[#222e35] h-full flex flex-col z-40 shadow-2xl md:shadow-none animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="h-16 bg-[#202c33] px-4 flex items-center justify-between border-b border-[#2a3942] shrink-0">
          <span className="font-semibold text-sm text-[#e9edef]">Shared Content</span>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#111b21] text-[#8696a0] hover:text-[#e9edef] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#222e35] text-xs font-medium text-[#8696a0] shrink-0">
          <button
            onClick={() => setTab('media')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              tab === 'media'
                ? 'border-[#00a884] text-[#00a884]'
                : 'border-transparent hover:text-[#e9edef]'
            }`}
          >
            Media ({mediaList.length})
          </button>
          <button
            onClick={() => setTab('docs')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              tab === 'docs'
                ? 'border-[#00a884] text-[#00a884]'
                : 'border-transparent hover:text-[#e9edef]'
            }`}
          >
            Docs ({docsList.length})
          </button>
          <button
            onClick={() => setTab('audio')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              tab === 'audio'
                ? 'border-[#00a884] text-[#00a884]'
                : 'border-transparent hover:text-[#e9edef]'
            }`}
          >
            Audio ({audioList.length})
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {/* Media Grid */}
          {tab === 'media' && (
            <div>
              {mediaList.length === 0 ? (
                <p className="text-center text-xs text-[#8696a0] mt-8">No shared photos or videos yet</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {mediaList.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => onMediaClick(m)}
                      className="aspect-square bg-black/40 rounded-lg overflow-hidden cursor-pointer relative group"
                    >
                      {m.type === 'image' ? (
                        <img
                          src={m.fileUrl}
                          alt={m.fileName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-black">
                          <Film size={24} className="text-[#00a884]" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Documents List */}
          {tab === 'docs' && (
            <div className="space-y-2">
              {docsList.length === 0 ? (
                <p className="text-center text-xs text-[#8696a0] mt-8">No documents shared yet</p>
              ) : (
                docsList.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between p-2.5 bg-[#202c33]/60 hover:bg-[#202c33] rounded-lg text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText size={22} className="text-[#00a884] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-[#e9edef] truncate">{m.fileName}</p>
                        <p className="text-[10px] text-[#8696a0]">
                          {formatFileSize(m.fileSize)} • {formatTime(m.timestamp)}
                        </p>
                      </div>
                    </div>
                    <a
                      href={m.fileUrl}
                      download={m.fileName}
                      className="p-1.5 hover:bg-[#111b21] rounded-full text-[#8696a0] hover:text-[#e9edef] transition-colors"
                    >
                      <Download size={16} />
                    </a>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Audio List */}
          {tab === 'audio' && (
            <div className="space-y-2">
              {audioList.length === 0 ? (
                <p className="text-center text-xs text-[#8696a0] mt-8">No audio notes shared yet</p>
              ) : (
                audioList.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 bg-[#202c33]/60 rounded-lg text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[#8696a0]">
                      <span className="flex items-center gap-1">
                        <Music size={14} className="text-[#00a884]" />
                        {m.sender}
                      </span>
                      <span>{formatTime(m.timestamp)}</span>
                    </div>
                    <audio controls src={m.fileUrl} className="w-full h-8" />
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
