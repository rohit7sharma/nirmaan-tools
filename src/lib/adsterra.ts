import { useEffect, useState } from 'react';
import { ADSTERRA_CONFIG, type AdsterraBannerConfig } from '../config/adsterra';
import {
  COOKIE_CONSENT_KEY,
  COOKIE_CONSENT_UPDATED_EVENT,
  hasAdvertisingConsent,
} from './consent';

export type AdLoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

/**
 * Tracks singleton scripts appended directly to the main document (Native Banner, Social Bar)
 * so SPA route changes and React StrictMode remounts never inject duplicates.
 */
const loadedDocumentScripts = new Map<string, HTMLScriptElement>();

/**
 * Tracks the currently mounted owner of the Native Banner container ID to prevent
 * duplicate `#container-...` elements in the DOM.
 */
let activeNativeOwnerToken: symbol | null = null;

/**
 * Persistent off-DOM host node for the Native Banner container.
 * When navigating between routes, the single container is re-attached instead of
 * creating duplicate IDs or reloading the Native Banner script.
 */
let persistentNativeHost: HTMLDivElement | null = null;

/**
 * Sequential FIFO queue ensuring atOptions-based iframe banners are configured
 * and loaded strictly one at a time, avoiding concurrent races or overwrites.
 */
let bannerQueue: Promise<void> = Promise.resolve();

export function enqueueBannerTask(task: () => Promise<void>): Promise<void> {
  const next = bannerQueue
    .catch(() => {
      // Never let a prior ad failure stall subsequent units.
    })
    .then(task);
  bannerQueue = next;
  return next;
}

/**
 * Builds an isolated HTML document for an atOptions iframe banner.
 * Each banner runs in its own iframe window so `atOptions` values never collide
 * across units, and Adsterra's synchronous `document.write` inside the iframe
 * never disrupts the main React document. No `eval` is used.
 */
export function buildBannerSrcDoc(config: AdsterraBannerConfig): string {
  const optionsLiteral = JSON.stringify({
    key: config.key,
    format: config.format,
    height: config.height,
    width: config.width,
    params: config.params,
  });

  // Escape any closing script sequence defensively even though config values are static constants.
  const safeOptions = optionsLiteral.replace(/<\//g, '<\\/');
  const safeSrc = config.scriptSrc.replace(/"/g, '&quot;');

  return [
    '<!doctype html>',
    '<html><head><meta charset="utf-8" /><style>',
    'html,body{margin:0;padding:0;overflow:hidden;background:transparent;display:flex;align-items:center;justify-content:center;width:100%;height:100%;}',
    '</style></head><body>',
    `<script>atOptions = ${safeOptions};</script>`,
    `<script data-cfasync="false" src="${safeSrc}"></script>`,
    '</body></html>',
  ].join('');
}

export function getOrCreateDocumentScript(options: {
  unitId: string;
  src: string;
  async?: boolean;
  fetchPriority?: 'high' | 'low' | 'auto';
  mountTarget?: 'head' | 'body';
  onLoad?: () => void;
  onError?: () => void;
}): { script: HTMLScriptElement | null; alreadyExists: boolean; blockedByConsent?: boolean } {
  ensureConsentRevocationListener();

  // Defense-in-depth: never inject non-essential advertising scripts without explicit "all" consent.
  if (!hasAdvertisingConsent()) {
    return { script: null, alreadyExists: false, blockedByConsent: true };
  }

  const existing =
    loadedDocumentScripts.get(options.unitId) ||
    (document.querySelector(`script[data-adsterra-unit="${options.unitId}"]`) as HTMLScriptElement | null) ||
    (document.querySelector(`script[src="${options.src}"]`) as HTMLScriptElement | null);

  if (existing) {
    loadedDocumentScripts.set(options.unitId, existing);
    const currentState = existing.getAttribute('data-adsterra-status');
    if (currentState === 'loaded') {
      options.onLoad?.();
    } else if (currentState === 'error') {
      options.onError?.();
    } else {
      if (options.onLoad) existing.addEventListener('load', options.onLoad, { once: true });
      if (options.onError) existing.addEventListener('error', options.onError, { once: true });
    }
    return { script: existing, alreadyExists: true };
  }

  const script = document.createElement('script');
  script.src = options.src;
  script.setAttribute('data-cfasync', 'false');
  script.setAttribute('data-adsterra-unit', options.unitId);
  script.setAttribute('data-adsterra-status', 'loading');

  if (options.async) {
    script.async = true;
  }
  if (options.fetchPriority) {
    script.setAttribute('fetchpriority', options.fetchPriority);
  }

  script.addEventListener(
    'load',
    () => {
      script.setAttribute('data-adsterra-status', 'loaded');
      options.onLoad?.();
    },
    { once: true }
  );

  script.addEventListener(
    'error',
    () => {
      script.setAttribute('data-adsterra-status', 'error');
      options.onError?.();
    },
    { once: true }
  );

  const target = options.mountTarget === 'head' ? document.head : document.body;
  target.appendChild(script);
  loadedDocumentScripts.set(options.unitId, script);

  return { script, alreadyExists: false };
}

export function claimNativeContainer(token: symbol, containerId: string): HTMLDivElement | null {
  if (activeNativeOwnerToken && activeNativeOwnerToken !== token) {
    return null;
  }

  // Ensure no foreign duplicate element with the same ID exists anywhere in the document.
  const existingEl = document.getElementById(containerId);
  if (existingEl && existingEl !== persistentNativeHost) {
    return null;
  }

  if (!persistentNativeHost) {
    persistentNativeHost = document.createElement('div');
    persistentNativeHost.id = containerId;
    persistentNativeHost.className = 'w-full min-h-[120px]';
  }

  activeNativeOwnerToken = token;
  return persistentNativeHost;
}

export function releaseNativeContainer(token: symbol): void {
  if (activeNativeOwnerToken === token) {
    activeNativeOwnerToken = null;
  }
}

export const SOCIAL_BAR_DISMISSED_KEY = 'nirmaan-social-bar-dismissed';
export const SOCIAL_BAR_STATE_EVENT = 'nirmaan:social-bar-state';

let socialBarSuppressedInSession = false;
let socialBarPreExistingNodes: WeakSet<Node> = new WeakSet();
let socialBarTrackedNodes: Set<Element> = new Set();
let socialBarObserver: MutationObserver | null = null;
let socialBarTrackingActive = false;
let consentListenerAttached = false;

export function isSocialBarDismissed(): boolean {
  if (socialBarSuppressedInSession) return true;
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOCIAL_BAR_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

function isProtectedAppNode(node: Element): boolean {
  if (node.id === 'root') return true;
  if (node.getAttribute('data-nirmaan-ui') === 'true') return true;
  if (node.hasAttribute('data-adsterra-slot')) return true;
  if (node.id === ADSTERRA_CONFIG.nativeBanner.containerId) return true;
  if (node.querySelector('#root, [data-nirmaan-ui="true"], [data-adsterra-slot]')) return true;
  if (node.querySelector(`#${ADSTERRA_CONFIG.nativeBanner.containerId}`)) return true;

  const tag = node.tagName.toLowerCase();
  if (tag === 'meta' || tag === 'link' || tag === 'title') return true;

  if (tag === 'script') {
    const unit = node.getAttribute('data-adsterra-unit') || '';
    const src = (node.getAttribute('src') || '').toLowerCase();
    if (unit.startsWith('social-bar-')) return false;
    if (unit.startsWith('native-') || src.includes('google') || src.includes('gstatic') || src.includes('firebase')) {
      return true;
    }
    if (!src.includes('bauval.org/14/')) return true;
  }

  const idAndClass = `${node.id || ''} ${typeof node.className === 'string' ? node.className : ''}`.toLowerCase();
  if (idAndClass.includes('firebase') || idAndClass.includes('g_id_') || idAndClass.includes('google-auth')) {
    return true;
  }

  return false;
}

function looksLikeSocialBarOverlay(node: Element): boolean {
  if (isProtectedAppNode(node)) return false;

  const tag = node.tagName.toLowerCase();
  if (tag === 'script') {
    const unit = node.getAttribute('data-adsterra-unit') || '';
    const src = node.getAttribute('src') || '';
    return unit.startsWith('social-bar-') || src.includes('bauval.org/14/');
  }

  if (socialBarTrackedNodes.has(node)) return true;

  if (node.hasAttribute('shadowroot') || node.shadowRoot) return true;

  const html = node.outerHTML || '';
  if (html.includes('bauval.org/14/') || html.includes(ADSTERRA_CONFIG.socialBar.key)) {
    return true;
  }

  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const style = window.getComputedStyle(node);
    const zIndex = Number.parseInt(style.zIndex || '0', 10);
    if ((style.position === 'fixed' || style.position === 'sticky') && (zIndex >= 100 || tag === 'iframe' || tag === 'div' || tag === 'aside')) {
      return true;
    }
  }

  // Also check immediate overlay children injected inside a wrapper div.
  const nested = node.querySelector('iframe, [style*="position: fixed"], [style*="position:fixed"], a[href*="bauval"]');
  if (nested) return true;

  return false;
}

function removeSocialBarElement(el: Element): void {
  try {
    el.remove();
  } catch {
    if (el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }
}

function ensureSocialBarObserver(): void {
  if (typeof document === 'undefined' || !document.body || typeof MutationObserver === 'undefined') {
    return;
  }
  if (socialBarObserver) return;

  socialBarObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((added) => {
        if (!(added instanceof Element)) return;
        if (isProtectedAppNode(added)) return;
        if (socialBarPreExistingNodes.has(added)) return;

        if (socialBarSuppressedInSession || !hasAdvertisingConsent()) {
          if (looksLikeSocialBarOverlay(added)) {
            removeSocialBarElement(added);
          }
          return;
        }

        if (socialBarTrackingActive && added.tagName.toLowerCase() !== 'script') {
          socialBarTrackedNodes.add(added);
        }
      });
    }
  });

  socialBarObserver.observe(document.body, { childList: true, subtree: false });
}

export function prepareSocialBarTracking(): void {
  if (typeof document === 'undefined' || !document.body) return;
  if (!socialBarTrackingActive) {
    socialBarPreExistingNodes = new WeakSet();
    Array.from(document.body.children).forEach((child) => {
      socialBarPreExistingNodes.add(child);
    });
    socialBarTrackingActive = true;
  }
  ensureSocialBarObserver();
}

export function removeInjectedSocialBarNodes(): number {
  if (typeof document === 'undefined' || !document.body) return 0;
  let removed = 0;

  // Remove any explicitly tracked DOM nodes injected after Social Bar loaded.
  socialBarTrackedNodes.forEach((node) => {
    if (!isProtectedAppNode(node) && node.isConnected) {
      removeSocialBarElement(node);
      removed++;
    }
  });
  socialBarTrackedNodes.clear();

  // Sweep direct body children for any recreated or shadow/fixed Social Bar overlays.
  Array.from(document.body.children).forEach((child) => {
    if (socialBarPreExistingNodes.has(child)) return;
    if (isProtectedAppNode(child)) return;
    if (looksLikeSocialBarOverlay(child)) {
      removeSocialBarElement(child);
      removed++;
    }
  });

  // Remove Social Bar script tags so route checks don't keep an active reference.
  document.querySelectorAll('script[data-adsterra-unit^="social-bar-"], script[src*="bauval.org/14/"]').forEach((el) => {
    removeSocialBarElement(el);
    removed++;
  });

  const socialUnitId = `social-bar-${ADSTERRA_CONFIG.socialBar.key}`;
  loadedDocumentScripts.delete(socialUnitId);

  return removed;
}

/**
 * Removes injected Adsterra scripts, Native Banner containers, banner iframes,
 * and Social Bar overlays when advertising consent is revoked ("Essential Only").
 * Intentionally does NOT alter `SOCIAL_BAR_DISMISSED_KEY` so explicit user close
 * preferences remain preserved if advertising consent is later re-enabled.
 * Never touches protected app UI (`#root`, `[data-nirmaan-ui="true"]`) or Firebase scripts.
 */
export function revokeAdvertisingConsentCleanup(): number {
  if (typeof document === 'undefined' || !document.body) return 0;
  let removed = 0;

  ensureSocialBarObserver();
  removed += removeInjectedSocialBarNodes();

  // Remove Native Banner script tag and reset its persistent host container.
  document.querySelectorAll('script[data-adsterra-unit^="native-"], script[src*="bauval.org/21/"]').forEach((el) => {
    removeSocialBarElement(el);
    removed++;
  });
  const nativeUnitId = `native-${ADSTERRA_CONFIG.nativeBanner.key}`;
  loadedDocumentScripts.delete(nativeUnitId);
  if (persistentNativeHost) {
    persistentNativeHost.replaceChildren();
    if (persistentNativeHost.parentNode) {
      persistentNativeHost.parentNode.removeChild(persistentNativeHost);
    }
    persistentNativeHost = null;
  }
  activeNativeOwnerToken = null;

  // Remove any active Adsterra banner iframes inside dedicated ad slots.
  document.querySelectorAll('[data-adsterra-slot] iframe[data-adsterra-key]').forEach((el) => {
    removeSocialBarElement(el);
    removed++;
  });

  return removed;
}

function handleConsentStateChange(): void {
  if (!hasAdvertisingConsent()) {
    revokeAdvertisingConsentCleanup();
    return;
  }

  // If advertising consent was re-granted and the user did NOT explicitly dismiss
  // the Social Bar, release the observer so future consented Social Bar loads work.
  if (!socialBarSuppressedInSession && !isSocialBarDismissed() && socialBarObserver) {
    socialBarObserver.disconnect();
    socialBarObserver = null;
    socialBarTrackingActive = false;
  }
}

export function ensureConsentRevocationListener(): void {
  if (consentListenerAttached || typeof window === 'undefined') return;
  consentListenerAttached = true;

  window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, handleConsentStateChange);
  window.addEventListener('storage', (e: StorageEvent) => {
    if (e.key === COOKIE_CONSENT_KEY || e.key === null) {
      handleConsentStateChange();
    }
  });
}

export function dismissSocialBar(): void {
  socialBarSuppressedInSession = true;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SOCIAL_BAR_DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage quota/privacy mode failures; in-session suppression still applies.
    }
  }
  ensureSocialBarObserver();
  removeInjectedSocialBarNodes();

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SOCIAL_BAR_STATE_EVENT, { detail: { dismissed: true } }));
  }
}

export function resetSocialBarDismissed(): void {
  socialBarSuppressedInSession = false;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(SOCIAL_BAR_DISMISSED_KEY);
    } catch {
      // Ignore storage failures.
    }
  }

  if (socialBarObserver) {
    socialBarObserver.disconnect();
    socialBarObserver = null;
  }
  socialBarTrackingActive = false;

  const socialUnitId = `social-bar-${ADSTERRA_CONFIG.socialBar.key}`;
  loadedDocumentScripts.delete(socialUnitId);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SOCIAL_BAR_STATE_EVENT, { detail: { dismissed: false } }));
  }
}

export function useIsMobileViewport(maxWidthPx = ADSTERRA_CONFIG.mobileMaxWidthPx): boolean {
  const getMatches = () => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(`(max-width: ${maxWidthPx}px)`).matches;
  };

  const [isMobile, setIsMobile] = useState<boolean>(getMatches);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia(`(max-width: ${maxWidthPx}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, [maxWidthPx]);

  return isMobile;
}
