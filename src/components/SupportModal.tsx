/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Heart, Coffee, ExternalLink } from 'lucide-react';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  closeLabel?: string;
}

export const SupportModal: React.FC<SupportModalProps> = ({
  isOpen,
  onClose,
  closeLabel = 'Back to Studio',
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <div
        className="w-full max-w-[540px] rounded-lg bg-[#14171f] border border-slate-700/70 shadow-[0_24px_70px_rgba(0,0,0,0.75)] overflow-hidden text-slate-200 font-sans select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-700/60 bg-[#171b24]">
          <h2
            id="support-modal-title"
            className="text-xs sm:text-[13px] font-bold tracking-[0.08em] uppercase text-white"
          >
            SUPPORT SYN-TRACKER
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
            aria-label="Close support dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          {/* Open-Hearted Message Card */}
          <div className="rounded-md bg-[#0e1117] border border-slate-700/60 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-400 shrink-0" />
              <h3 className="text-[13px] sm:text-sm font-semibold text-white">
                100% Free, Local-First &amp; Open-Hearted
              </h3>
            </div>

            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300">
              SYN-Tracker has no paywalls, no subscriptions, no accounts, and no watermarks. Every
              feature &mdash; from the 16-track Web Audio pattern sequencer and authentic retro
              soundchip engines to 3D cover design and WAV/MOD export &mdash; is free to use for
              personal and commercial projects.
            </p>

            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-400">
              If SYN-Tracker saves you time or sparks joy in your workflow, a completely voluntary
              coffee or tip helps fuel ongoing development and future roadmap updates.
            </p>
          </div>

          {/* Buy Me a Coffee Action Card */}
          <a
            href="https://buymeacoffee.com/hj_wuethrich"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between gap-4 rounded-md bg-[#121a28] hover:bg-[#172235] border border-slate-700/80 hover:border-sky-500/60 p-3.5 transition-all cursor-pointer shadow-sm"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded bg-[#0b0e14] border border-slate-800 flex items-center justify-center shrink-0 group-hover:border-amber-500/40 transition-colors">
                <Coffee className="w-5 h-5 text-amber-400 group-hover:scale-110 transition-transform" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white group-hover:text-amber-200 transition-colors">
                  Buy Me a Coffee
                </div>
                <div className="text-xs font-mono text-sky-400 group-hover:text-sky-300 truncate">
                  buymeacoffee.com/hj_wuethrich
                </div>
              </div>
            </div>

            <ExternalLink className="w-4 h-4 text-sky-400 group-hover:text-sky-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0 mr-1" />
          </a>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800/90 flex items-center justify-between gap-3 bg-[#14171f]">
          <span className="text-[11px] sm:text-xs text-slate-500">
            Thank you for making music with SYN-Tracker.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-[#182234] hover:bg-[#212f47] border border-slate-600/80 hover:border-slate-500 text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
