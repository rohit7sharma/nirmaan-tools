import { useEffect, useState } from 'react';

export type CookieConsentChoice = 'all' | 'essential';

export const COOKIE_CONSENT_KEY = 'nirmaan-cookie-consent';
export const COOKIE_CONSENT_UPDATED_EVENT = 'nirmaan:cookie-consent-updated';
export const OPEN_COOKIE_PREFERENCES_EVENT = 'nirmaan:open-cookie-preferences';

export function getCookieConsent(): CookieConsentChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (val === 'all' || val === 'essential') return val;
    return null;
  } catch {
    return null;
  }
}

export function setCookieConsent(choice: CookieConsentChoice): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    } catch {
      // Ignore storage quota or private-mode errors
    }
    window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_UPDATED_EVENT, { detail: choice }));
  }
}

export function hasAdvertisingConsent(): boolean {
  return getCookieConsent() === 'all';
}

export function openCookiePreferences(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_COOKIE_PREFERENCES_EVENT));
  }
}

export function useAdvertisingConsent(): boolean {
  const [allowed, setAllowed] = useState<boolean>(() => hasAdvertisingConsent());

  useEffect(() => {
    const sync = () => setAllowed(hasAdvertisingConsent());
    sync();

    const onStorage = (e: StorageEvent) => {
      if (e.key === COOKIE_CONSENT_KEY || e.key === null) {
        sync();
      }
    };

    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return allowed;
}
