import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ADSTERRA_CONFIG } from '../../config/adsterra';
import { useApp } from '../../context/AppContext';
import {
  SOCIAL_BAR_DISMISSED_KEY,
  SOCIAL_BAR_STATE_EVENT,
  dismissSocialBar,
  getOrCreateDocumentScript,
  isSocialBarDismissed,
  prepareSocialBarTracking,
} from '../../lib/adsterra';

import { useAdvertisingConsent, hasAdvertisingConsent } from '../../lib/consent';

/**
 * Adsterra Unit 3 — Social Bar (Zone ID 32989749).
 * Loads only after explicit advertising consent ("all"), honors persistent
 * dismissal in localStorage, exposes a clearly visible Close (×) button that
 * removes injected overlays without reloading the page, and prevents recreation.
 */
export const AdsterraSocialBar: React.FC = () => {
  const { settings } = useApp();
  const hasAdConsent = useAdvertisingConsent();
  const config = ADSTERRA_CONFIG.socialBar;
  const [dismissed, setDismissed] = useState<boolean>(() => isSocialBarDismissed());
  const [scriptFailed, setScriptFailed] = useState<boolean>(false);

  const isEnabled = ADSTERRA_CONFIG.enabled && config.enabled && settings.adsEnabled && hasAdConsent;
  const shouldLoad = isEnabled && !dismissed;

  useEffect(() => {
    const syncState = () => {
      const nextDismissed = isSocialBarDismissed();
      setDismissed(nextDismissed);
      if (!nextDismissed) {
        setScriptFailed(false);
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === SOCIAL_BAR_DISMISSED_KEY || e.key === null) {
        syncState();
      }
    };

    window.addEventListener(SOCIAL_BAR_STATE_EVENT, syncState);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(SOCIAL_BAR_STATE_EVENT, syncState);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!shouldLoad) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled || isSocialBarDismissed() || !hasAdvertisingConsent()) return;
      try {
        prepareSocialBarTracking();
        getOrCreateDocumentScript({
          unitId: `social-bar-${config.key}`,
          src: config.scriptSrc,
          async: true,
          mountTarget: 'body',
          onError: () => {
            if (!cancelled) setScriptFailed(true);
          },
        });
      } catch {
        if (!cancelled) setScriptFailed(true);
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [shouldLoad, config]);

  if (!shouldLoad || scriptFailed) {
    return null;
  }

  return (
    <button
      type="button"
      data-nirmaan-ui="true"
      aria-label="Close Social Bar advertisement"
      onClick={() => {
        setDismissed(true);
        dismissSocialBar();
      }}
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-3 z-[2147483647] inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-lg backdrop-blur-sm text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600"
    >
      <X className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Close ad</span>
    </button>
  );
};
