import React, { useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';

export function LocalhostNotice() {
  const [dismissed, setDismissed] = useState(false);

  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '[::1]');

  if (!isLocalhost || dismissed) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9998] w-[calc(100%-2rem)] max-w-lg bg-[#111b21]/95 backdrop-blur-md border border-amber-500/40 text-amber-200 rounded-xl shadow-2xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs leading-relaxed"
    >
      <ShieldAlert size={16} className="text-amber-400 shrink-0 mt-0.5" />
      <p className="flex-1">
        <span className="font-semibold text-amber-300">Security Notice:</span>{' '}
        This application is running on <code className="bg-amber-500/15 px-1 py-0.5 rounded text-amber-200">localhost</code> for testing purposes.
        For security reasons, the original live link can only be provided by the master of the application.
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss security notice"
        className="p-0.5 text-amber-300/80 hover:text-amber-100 transition-colors shrink-0 cursor-pointer"
      >
        <X size={15} />
      </button>
    </div>
  );
}
