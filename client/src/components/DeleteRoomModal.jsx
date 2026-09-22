import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

export function DeleteRoomModal({ roomCode, onConfirm, onCancel, loading }) {
  if (!roomCode) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#111b21] border border-[#202c33] rounded-2xl w-full max-w-sm text-[#e9edef] p-5 shadow-2xl relative animate-in zoom-in-95 duration-150">
        <button
          onClick={onCancel}
          disabled={loading}
          className="absolute top-4 right-4 text-[#8696a0] hover:text-[#e9edef] p-1 rounded-full hover:bg-[#202c33] transition-colors"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Delete Room #{roomCode}?</h2>
            <p className="text-xs text-[#8696a0]">Host administrative action</p>
          </div>
        </div>

        <p className="text-xs text-[#8696a0] leading-relaxed mb-5">
          This will permanently drop the room, purge all associated chat message rows from the database, and remove uploaded attachment files from disk. All connected participants will be redirected.
        </p>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 bg-[#202c33] hover:bg-[#2a3942] rounded-xl text-xs font-semibold text-[#8696a0] hover:text-[#e9edef] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(roomCode)}
            disabled={loading}
            className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
          >
            <Trash2 size={14} />
            <span>{loading ? 'Deleting...' : 'Delete Room'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
