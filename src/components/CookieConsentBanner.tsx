import React, { useEffect, useState } from 'react';
import { Cookie, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  COOKIE_CONSENT_KEY,
  OPEN_COOKIE_PREFERENCES_EVENT,
  getCookieConsent,
  setCookieConsent,
  type CookieConsentChoice,
} from '../lib/consent';

export const CookieConsentBanner: React.FC = () => {
  const { navigate } = useApp();
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<CookieConsentChoice | null>(null);

  useEffect(() => {
    const saved = getCookieConsent();
    setCurrent(saved);
    if (!saved) {
      setVisible(true);
    }

    const onOpen = () => {
      setCurrent(getCookieConsent());
      setVisible(true);
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === COOKIE_CONSENT_KEY) {
        const next = getCookieConsent();
        setCurrent(next);
        setVisible(!next);
      }
    };

    window.addEventListener(OPEN_COOKIE_PREFERENCES_EVENT, onOpen);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(OPEN_COOKIE_PREFERENCES_EVENT, onOpen);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  if (!visible) return null;

  const choose = (choice: CookieConsentChoice) => {
    setCookieConsent(choice);
    setCurrent(choice);
    setVisible(false);
  };

  return (
    <div
      data-nirmaan-ui="true"
      role="dialog"
      aria-live="polite"
      aria-label="Cookie preferences"
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:bottom-4 sm:max-w-md z-50 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-4 sm:p-5 text-slate-900 dark:text-slate-100"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Cookie className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Cookie &amp; Privacy Preferences</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              We use essential browser storage for theme and tool preferences. Optional cookies may be used by display advertising partners (Adsterra / Google AdSense). All 100 tools work either way.{' '}
              <a
                href="/cookie-policy"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/cookie-policy');
                }}
                className="text-blue-700 dark:text-blue-400 font-medium underline hover:no-underline"
              >
                Cookie Policy
              </a>
            </p>
            {current && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Current choice: <strong className="text-slate-800 dark:text-slate-200">{current === 'all' ? 'All cookies accepted' : 'Essential only'}</strong>
              </p>
            )}
          </div>
        </div>
        {current && (
          <button
            type="button"
            onClick={() => setVisible(false)}
            aria-label="Close cookie preferences"
            className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 justify-end">
        <button
          type="button"
          onClick={() => choose('essential')}
          className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => choose('all')}
          className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white transition-colors"
        >
          Accept All
        </button>
      </div>
    </div>
  );
};
