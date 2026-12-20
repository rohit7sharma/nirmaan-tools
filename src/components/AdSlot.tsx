import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSlotProps {
  slotKey: 'header' | 'sidebar' | 'in-content' | 'footer';
  className?: string;
}

export const AdSlot: React.FC<AdSlotProps> = ({ slotKey, className = '' }) => {
  const { settings, adPlacements } = useApp();
  const placement = adPlacements.find((p) => p.slotKey === slotKey);

  const effectiveClientId = (settings.adsenseClientId || import.meta.env.VITE_ADSENSE_CLIENT_ID || '').trim();
  const isLiveAd =
    settings.adsEnabled &&
    Boolean(placement?.enabled) &&
    Boolean(effectiveClientId) &&
    Boolean(placement?.adUnitId.trim());

  useEffect(() => {
    if (!isLiveAd) return;
    if (!/^ca-pub-\d{10,20}$/.test(effectiveClientId)) return;

    const existing = document.querySelector(`script[data-adsense-client="${effectiveClientId}"]`);
    if (!existing) {
      const s = document.createElement('script');
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(effectiveClientId)}`;
      s.setAttribute('data-adsense-client', effectiveClientId);
      document.head.appendChild(s);
    }

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense initialization exceptions
    }
  }, [isLiveAd, effectiveClientId]);

  if (!settings.adsEnabled || !placement?.enabled) {
    return null;
  }

  if (isLiveAd) {
    return (
      <div className={`w-full overflow-hidden text-center ${className}`}>
        <div className="text-[11px] text-slate-400 dark:text-slate-500 mb-1">Advertisement</div>
        <ins
          className="adsbygoogle block"
          style={{ display: 'block' }}
          data-ad-client={effectiveClientId}
          data-ad-slot={placement.adUnitId.trim()}
          data-ad-format={placement.format === 'auto' ? 'auto' : placement.format}
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  if (!settings.showAdPlaceholders) {
    return null;
  }

  const heightClass =
    slotKey === 'sidebar'
      ? 'min-h-[250px]'
      : slotKey === 'in-content'
      ? 'min-h-[110px]'
      : 'min-h-[90px]';

  return (
    <div
      className={`w-full rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 flex flex-col items-center justify-center text-center px-4 py-3 ${heightClass} ${className}`}
      aria-label="Advertisement slot preview"
    >
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
        Advertisement · {placement.label}
      </span>
      <span className="text-xs text-slate-400 dark:text-slate-500 mt-1">
        Configure Publisher ID & Ad Slot in Admin → Monetization
      </span>
    </div>
  );
};
