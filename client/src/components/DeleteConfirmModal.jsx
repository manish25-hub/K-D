import React from 'react';
import { AlertTriangle } from 'lucide-react';

export function DeleteConfirmModal({ message, onConfirm, onCancel }) {
  if (!message) return null;

  return (
    <div className="fixed inset-0 z-60 bg-black/70 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-100"
      onClick={onCancel}>
      <div className="bg-[#1f2c34] border border-[#2a3942] rounded-2xl shadow-2xl p-6 max-w-sm w-full"
        onClick={(e) => e.stopPropagation()}>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center text-red-400">
            <AlertTriangle size={22} />
          </div>
          <h3 className="text-[#e9edef] font-semibold text-sm">Delete Message?</h3>
        </div>

        <p className="text-[#8696a0] text-xs leading-relaxed mb-5">
          This message will be deleted for everyone in this room. The message content will be replaced with
          <span className="italic text-[#aebac1]"> "This message was deleted"</span>.
        </p>

        <div className="flex items-center justify-end gap-3">
          <button onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#8696a0] hover:text-[#e9edef] hover:bg-[#202c33] rounded-lg transition-colors">
            Cancel
          </button>
          <button onClick={() => onConfirm(message.id)}
            className="px-4 py-2 text-sm font-medium bg-red-500/90 text-white rounded-lg hover:bg-red-600 transition-colors active:scale-95">
            Delete for everyone
          </button>
        </div>
      </div>
    </div>
  );
}
