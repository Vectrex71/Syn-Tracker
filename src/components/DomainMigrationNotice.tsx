/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ExternalLink, X } from 'lucide-react';

export const TARGET_DOMAIN = 'https://syntracker.syn-labs.app';
export const TARGET_HOSTNAME = 'syntracker.syn-labs.app';
export const STORAGE_KEY_DISMISSED = 'syn_tracker_domain_migration_dismissed';

/**
 * Checks if the current visitor is loading the app from the old domain (syn-tracker.online)
 * or if a preview query param (?domain_notice=1 / ?migration_notice=1) is present.
 */
export function isOldDomainVisitor(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const host = (window.location.hostname || '').toLowerCase();
    const isOldDomain = host === 'syn-tracker.online' || host.endsWith('.syn-tracker.online');
    
    // Also support preview testing via URL params
    const search = (window.location.search || '').toLowerCase();
    const isPreview = search.includes('domain_notice') || 
                      search.includes('migration_notice') || 
                      search.includes('test_migration');

    return isOldDomain || isPreview;
  } catch {
    return false;
  }
}

interface DomainMigrationNoticeProps {
  /** Optional override to force visibility (useful for settings / preview) */
  forceShow?: boolean;
}

export const DomainMigrationNotice: React.FC<DomainMigrationNoticeProps> = ({ forceShow = false }) => {
  const [isVisitorMatching, setIsVisitorMatching] = useState<boolean>(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);

  useEffect(() => {
    const matches = forceShow || isOldDomainVisitor();
    setIsVisitorMatching(matches);

    if (matches) {
      try {
        const stored = sessionStorage.getItem(STORAGE_KEY_DISMISSED);
        if (stored === 'true' && !forceShow) {
          setIsDismissed(true);
        }
      } catch {
        // Ignore storage access errors
      }
    }
  }, [forceShow]);

  // Don't render anything if the visitor is not on syn-tracker.online and not in preview mode
  if (!isVisitorMatching) {
    return null;
  }

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      sessionStorage.setItem(STORAGE_KEY_DISMISSED, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <AnimatePresence>
      {!isDismissed && (
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -30 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed top-0 left-0 right-0 z-[160] shadow-md select-none"
        >
          <div className="bg-[#0b121e]/95 backdrop-blur-md border-b border-sky-500/25 text-slate-200">
            <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center justify-center relative text-xs">
              
              {/* Centered message only */}
              <div className="flex items-center justify-center gap-2 text-center text-slate-300 font-sans text-xs">
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-mono font-semibold shrink-0">
                  Notice
                </span>
                <span>
                  From <strong>August 25, 2027</strong>, Syn-Tracker will move exclusively to{' '}
                  <a
                    href={TARGET_DOMAIN}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono font-semibold text-sky-400 hover:text-sky-300 underline underline-offset-2 inline-flex items-center gap-0.5"
                  >
                    <span>syntracker.syn-labs.app</span>
                    <ExternalLink className="w-3 h-3 inline opacity-70" />
                  </a>
                </span>
              </div>

              {/* Close [X] button on the right */}
              <button
                type="button"
                onClick={handleDismiss}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Dismiss"
                aria-label="Dismiss banner"
              >
                <X className="w-3.5 h-3.5" />
              </button>

            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
