import React, { useEffect, useRef, useState } from 'react';
import { ADSTERRA_CONFIG } from '../../config/adsterra';
import { useApp } from '../../context/AppContext';
import { buildBannerSrcDoc, enqueueBannerTask, type AdLoadStatus } from '../../lib/adsterra';
import { hasAdvertisingConsent, useAdvertisingConsent } from '../../lib/consent';

export interface AdsterraBanner300x250Props {
  placement?: string;
  className?: string;
}

/**
 * Adsterra Unit 1 — Banner 300x250 (Zone ID 32989747).
 * Runs inside an isolated sandboxed iframe scheduled through a sequential FIFO queue
 * so `atOptions` never conflicts with the 320x50 mobile banner. Only loads when
 * explicit advertising consent ("all") has been granted.
 */
export const AdsterraBanner300x250: React.FC<AdsterraBanner300x250Props> = ({
  placement = 'default',
  className = '',
}) => {
  const { settings } = useApp();
  const hasAdConsent = useAdvertisingConsent();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<AdLoadStatus>('idle');

  const config = ADSTERRA_CONFIG.banner300x250;
  const shouldRender = ADSTERRA_CONFIG.enabled && config.enabled && settings.adsEnabled && hasAdConsent;

  useEffect(() => {
    if (!shouldRender) {
      setStatus('idle');
      return;
    }
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let frame: HTMLIFrameElement | null = null;
    let timerId: number | null = null;

    const scheduleTimer = window.setTimeout(() => {
      if (cancelled || !hasAdvertisingConsent()) return;
      enqueueBannerTask(
        () =>
          new Promise<void>((resolve) => {
            if (cancelled || !host.isConnected || !hasAdvertisingConsent()) {
              resolve();
              return;
            }

            // Avoid duplicating an already mounted banner frame inside this container.
            if (host.querySelector(`iframe[data-adsterra-key="${config.key}"]`)) {
              resolve();
              return;
            }

            setStatus('loading');
            host.replaceChildren();

            let settled = false;
            const settle = (nextStatus: AdLoadStatus) => {
              if (settled) return;
              settled = true;
              if (timerId !== null) {
                window.clearTimeout(timerId);
                timerId = null;
              }
              if (!cancelled) {
                setStatus(nextStatus);
              }
              resolve();
            };

            try {
              frame = document.createElement('iframe');
              frame.width = String(config.width);
              frame.height = String(config.height);
              frame.title = 'Advertisement';
              frame.setAttribute('scrolling', 'no');
              frame.setAttribute('frameborder', '0');
              frame.setAttribute('data-adsterra-key', config.key);
              frame.setAttribute('data-adsterra-placement', placement);
              // Allow ad scripts and popups in a new tab only; omit allow-top-navigation to block forced redirects.
              frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
              frame.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
              frame.style.width = `${config.width}px`;
              frame.style.height = `${config.height}px`;
              frame.style.border = '0';
              frame.style.overflow = 'hidden';
              frame.style.display = 'block';

              frame.addEventListener('load', () => settle('loaded'), { once: true });
              frame.addEventListener('error', () => settle('error'), { once: true });

              timerId = window.setTimeout(() => {
                settle('loaded');
              }, ADSTERRA_CONFIG.loadTimeoutMs);

              frame.srcdoc = buildBannerSrcDoc(config);
              host.appendChild(frame);
            } catch {
              settle('error');
            }
          })
      );
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(scheduleTimer);
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      if (frame && frame.parentNode === host) {
        host.removeChild(frame);
      }
    };
  }, [shouldRender, config, placement]);

  if (!shouldRender || status === 'error') {
    return null;
  }

  return (
    <div
      className={`w-full flex flex-col items-center justify-center overflow-hidden ${className}`}
      data-adsterra-slot="banner-300x250"
      data-adsterra-placement={placement}
      aria-label="Advertisement"
    >
      {ADSTERRA_CONFIG.showDisclosureLabel && (
        <span className="text-[11px] font-medium tracking-wide uppercase text-slate-400 dark:text-slate-500 mb-1.5 select-none">
          Advertisement
        </span>
      )}
      <div
        ref={hostRef}
        className="w-[300px] h-[250px] max-w-full flex items-center justify-center overflow-hidden rounded-lg bg-slate-50/60 dark:bg-slate-900/40"
      />
    </div>
  );
};
