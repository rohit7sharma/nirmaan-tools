import React, { useEffect, useRef, useState } from 'react';
import { ADSTERRA_CONFIG } from '../../config/adsterra';
import { useApp } from '../../context/AppContext';
import {
  claimNativeContainer,
  getOrCreateDocumentScript,
  releaseNativeContainer,
  type AdLoadStatus,
} from '../../lib/adsterra';

import { useAdvertisingConsent, hasAdvertisingConsent } from '../../lib/consent';

export interface AdsterraNativeBannerProps {
  placement?: string;
  className?: string;
}

/**
 * Adsterra Unit 2 — Native Banner (Zone ID 32989748).
 * Ensures the container ID appears at most once in the DOM, loads only after
 * explicit advertising consent ("all"), and runs at most once per consented session.
 */
export const AdsterraNativeBanner: React.FC<AdsterraNativeBannerProps> = ({
  placement = 'default',
  className = '',
}) => {
  const { settings } = useApp();
  const hasAdConsent = useAdvertisingConsent();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const ownerTokenRef = useRef<symbol | null>(null);
  if (!ownerTokenRef.current) {
    ownerTokenRef.current = Symbol('adsterra-native-banner');
  }
  const [status, setStatus] = useState<AdLoadStatus>('idle');
  const [hasOwnership, setHasOwnership] = useState<boolean>(true);

  const config = ADSTERRA_CONFIG.nativeBanner;
  const shouldRender = ADSTERRA_CONFIG.enabled && config.enabled && settings.adsEnabled && hasAdConsent;

  useEffect(() => {
    if (!shouldRender) {
      setStatus('idle');
      return;
    }
    const wrapper = wrapperRef.current;
    const token = ownerTokenRef.current;
    if (!wrapper || !token) return;

    const nativeContainer = claimNativeContainer(token, config.containerId);
    if (!nativeContainer) {
      setHasOwnership(false);
      return;
    }

    setHasOwnership(true);
    let cancelled = false;

    if (nativeContainer.parentNode !== wrapper) {
      wrapper.appendChild(nativeContainer);
    }

    const scheduleTimer = window.setTimeout(() => {
      if (cancelled || !hasAdvertisingConsent()) return;
      setStatus('loading');
      try {
        const result = getOrCreateDocumentScript({
          unitId: `native-${config.key}`,
          src: config.scriptSrc,
          async: true,
          fetchPriority: 'high',
          mountTarget: 'body',
          onLoad: () => {
            if (!cancelled) setStatus('loaded');
          },
          onError: () => {
            if (!cancelled) setStatus('error');
          },
        });
        if (result.blockedByConsent && !cancelled) {
          setStatus('idle');
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(scheduleTimer);
      releaseNativeContainer(token);
      if (nativeContainer.parentNode === wrapper) {
        wrapper.removeChild(nativeContainer);
      }
    };
  }, [shouldRender, config]);

  if (!shouldRender || !hasOwnership || status === 'error') {
    return null;
  }

  return (
    <div
      className={`w-full max-w-full overflow-hidden ${className}`}
      data-adsterra-slot="native-banner"
      data-adsterra-placement={placement}
      aria-label="Advertisement"
    >
      {ADSTERRA_CONFIG.showDisclosureLabel && (
        <div className="text-[11px] font-medium tracking-wide uppercase text-slate-400 dark:text-slate-500 text-center mb-2 select-none">
          Advertisement
        </div>
      )}
      <div
        ref={wrapperRef}
        className="w-full min-h-[120px] flex items-center justify-center overflow-hidden rounded-xl"
      />
    </div>
  );
};
