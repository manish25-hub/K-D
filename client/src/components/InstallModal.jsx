import React from 'react';
import { Download, X, Smartphone, Monitor, Share, PlusSquare, MoreVertical, CheckCircle2 } from 'lucide-react';

export function InstallModal({ isOpen, onClose, deferredPrompt, onConfirmInstall }) {
  if (!isOpen) return null;

  const isIOS = typeof navigator !== 'undefined' && (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  );
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

  const handleInstallClick = () => {
    if (deferredPrompt) {
      onConfirmInstall();
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div 
        className="w-full max-w-sm bg-[#111b21] border border-[#2a3942] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with App Logo and Close */}
        <div className="relative bg-gradient-to-b from-[#202c33] to-[#111b21] p-5 pt-6 flex flex-col items-center text-center border-b border-[#222e35]">
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-[#8696a0] hover:text-[#e9edef] hover:bg-black/30 transition-colors cursor-pointer"
            title="Close"
          >
            <X size={18} />
          </button>

          {/* Icon Badge */}
          <div className="relative mb-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg border border-emerald-400/30">
              <span className="font-extrabold text-white text-xl tracking-wider">TT</span>
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#00a884] border-2 border-[#111b21] flex items-center justify-center text-white shadow-md">
              <Download size={13} className="stroke-[2.5]" />
            </div>
          </div>

          <h3 className="text-lg font-bold text-[#e9edef] tracking-tight">Add to Home Screen</h3>
          <p className="text-xs text-[#8696a0] mt-1">Download TeluguTunes directly to your device</p>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4">
          {deferredPrompt ? (
            /* Native Browser Install Prompt Available */
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#d1d7db] leading-relaxed text-center">
                Do you want to install <strong className="text-white">TeluguTunes</strong> onto your mobile desktop or home screen for faster full-screen music playback, high-definition audio, and instant alerts?
              </p>

              <div className="bg-[#182229] border border-[#222e35] rounded-xl p-3 space-y-2 text-xs text-[#8696a0]">
                <div className="flex items-center gap-2 text-[#e9edef]">
                  <CheckCircle2 size={15} className="text-[#00a884] shrink-0" />
                  <span>Launches standalone like a native app</span>
                </div>
                <div className="flex items-center gap-2 text-[#e9edef]">
                  <CheckCircle2 size={15} className="text-[#00a884] shrink-0" />
                  <span>No browser address bar or tabs</span>
                </div>
                <div className="flex items-center gap-2 text-[#e9edef]">
                  <CheckCircle2 size={15} className="text-[#00a884] shrink-0" />
                  <span>Encrypted background real-time sync</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 bg-[#202c33] hover:bg-[#2a3942] active:scale-95 text-[#e9edef] text-xs font-semibold rounded-xl transition-all cursor-pointer border border-[#2a3942]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="flex-1 py-2.5 px-4 bg-[#00a884] hover:bg-[#029071] active:scale-95 text-white text-xs font-semibold rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download size={15} className="stroke-[2.5]" />
                  <span>Download Now</span>
                </button>
              </div>
            </div>
          ) : isIOS ? (
            /* iOS Safari Instructions */
            <div className="space-y-3.5">
              <p className="text-xs text-[#d1d7db] text-center leading-relaxed">
                Apple requires installing via Safari's Share menu:
              </p>
              <div className="bg-[#182229] border border-[#222e35] rounded-xl p-3.5 space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-[#202c33] text-[#00a884] flex items-center justify-center font-bold shrink-0 mt-0.5">1</div>
                  <div className="text-[#e9edef] leading-snug">
                    Tap the <strong className="text-white">Share</strong> icon <Share size={13} className="inline-block mx-1 text-sky-400" /> at the bottom of Safari.
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-[#202c33] text-[#00a884] flex items-center justify-center font-bold shrink-0 mt-0.5">2</div>
                  <div className="text-[#e9edef] leading-snug">
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong> <PlusSquare size={13} className="inline-block mx-1 text-[#00a884]" />.
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-[#202c33] text-[#00a884] flex items-center justify-center font-bold shrink-0 mt-0.5">3</div>
                  <div className="text-[#e9edef] leading-snug">
                    Tap <strong className="text-white">Add</strong> in the top right corner.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 bg-[#00a884] hover:bg-[#029071] text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                Got It
              </button>
            </div>
          ) : (
            /* Android / Desktop Chrome Manual Instructions */
            <div className="space-y-3.5">
              <p className="text-xs text-[#d1d7db] text-center leading-relaxed">
                To download and add to your desktop or mobile home screen:
              </p>
              <div className="bg-[#182229] border border-[#222e35] rounded-xl p-3.5 space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-[#202c33] text-[#00a884] flex items-center justify-center font-bold shrink-0 mt-0.5">1</div>
                  <div className="text-[#e9edef] leading-snug">
                    {isAndroid ? (
                      <>Tap the browser menu <MoreVertical size={13} className="inline-block mx-1 text-[#00a884]" /> at the top right.</>
                    ) : (
                      <>Click the <strong className="text-white">Install</strong> icon <Download size={13} className="inline-block mx-1 text-[#00a884]" /> in your address bar.</>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-[#202c33] text-[#00a884] flex items-center justify-center font-bold shrink-0 mt-0.5">2</div>
                  <div className="text-[#e9edef] leading-snug">
                    Select <strong className="text-white">"Install App"</strong> or <strong className="text-white">"Add to Home screen"</strong>.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 bg-[#00a884] hover:bg-[#029071] text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                Got It
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
