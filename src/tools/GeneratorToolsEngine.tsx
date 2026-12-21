import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import JsBarcode from 'jsbarcode';
import { Copy, Check, Download, RefreshCw, Loader2 } from 'lucide-react';
import { DropZone } from '../components/DropZone';
import { copyToClipboard, downloadBlob, downloadText } from '../lib/format';

const WORDS = [
  'anchor', 'bamboo', 'bridge', 'canyon', 'cedar', 'cloud', 'comet', 'coral', 'crystal', 'delta',
  'ember', 'falcon', 'forest', 'garden', 'glacier', 'harbor', 'horizon', 'island', 'jasper', 'lantern',
  'meadow', 'monsoon', 'nectar', 'oasis', 'orbit', 'pebble', 'planet', 'quartz', 'ripple', 'river',
  'saffron', 'shadow', 'signal', 'silver', 'solar', 'spruce', 'summit', 'timber', 'valley', 'velvet',
  'voyage', 'willow', 'zephyr', 'canvas', 'cipher', 'cobalt', 'copper', 'marble', 'mosaic', 'prism',
];

const LOREM_WORDS = (
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ' +
  'ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure ' +
  'dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident'
).split(' ');

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const lig = l / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return (
    '#' +
    [r + m, g + m, b + m]
      .map((v) => Math.round(v * 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

function hexToHsl(hex: string): [number, number, number] {
  const m = /^#?([a-fA-F0-9]{6})$/.exec(hex.trim());
  if (!m) return [220, 80, 52];
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

function secureRandInt(max: number): number {
  if (!Number.isFinite(max) || max <= 0) return 0;
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % Math.floor(max);
}

function escapeWifiQr(value: string): string {
  return value.replace(/([\\;,:])/g, '\\$1');
}

export const GeneratorToolsEngine: React.FC<{ slug: string; onRun?: () => void }> = ({ slug, onRun }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // QR Generator
  const [qrMode, setQrMode] = useState<'url' | 'wifi' | 'email' | 'phone'>('url');
  const [qrText, setQrText] = useState('https://nirmaantools.app');
  const [wifiSsid, setWifiSsid] = useState('MyNetwork');
  const [wifiPass, setWifiPass] = useState('secret123');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [qrFg, setQrFg] = useState('#0f172a');
  const [qrBg, setQrBg] = useState('#ffffff');
  const [qrSize, setQrSize] = useState(320);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrSvg, setQrSvg] = useState('');

  // QR Scanner
  const [scanFiles, setScanFiles] = useState<File[]>([]);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // Barcode
  const barcodeRef = useRef<SVGSVGElement>(null);
  const [bcValue, setBcValue] = useState('123456789012');
  const [bcFormat, setBcFormat] = useState<'CODE128' | 'EAN13' | 'UPC' | 'CODE39'>('CODE128');
  const [bcError, setBcError] = useState<string | null>(null);

  // Password & Passphrase
  const [pwLen, setPwLen] = useState(16);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwLower, setPwLower] = useState(true);
  const [pwNum, setPwNum] = useState(true);
  const [pwSym, setPwSym] = useState(true);
  const [pwValue, setPwValue] = useState('');
  const [pwNotice, setPwNotice] = useState<string | null>(null);
  const [ppWords, setPpWords] = useState(4);
  const [ppSep, setPpSep] = useState('-');
  const [ppNum, setPpNum] = useState(true);

  // UUID
  const [uuidCount, setUuidCount] = useState(5);
  const [uuidUpper, setUuidUpper] = useState(false);
  const [uuidHyphen, setUuidHyphen] = useState(true);
  const [uuidList, setUuidList] = useState<string[]>([]);

  // Random Number
  const [rnMin, setRnMin] = useState(1);
  const [rnMax, setRnMax] = useState(100);
  const [rnCount, setRnCount] = useState(5);
  const [rnUnique, setRnUnique] = useState(true);
  const [rnResults, setRnResults] = useState<number[]>([]);
  const [rnNotice, setRnNotice] = useState<string | null>(null);

  // Lorem
  const [loremMode, setLoremMode] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [loremCount, setLoremCount] = useState(3);
  const [loremText, setLoremText] = useState('');

  // Gradient
  const [gType, setGType] = useState<'linear' | 'radial'>('linear');
  const [gAngle, setGAngle] = useState(135);
  const [gColor1, setGColor1] = useState('#2563EB');
  const [gColor2, setGColor2] = useState('#7C3AED');

  // Palette
  const [baseColor, setBaseColor] = useState('#2563EB');
  const [scheme, setScheme] = useState<'analogous' | 'complementary' | 'triadic' | 'monochrome'>('analogous');

  // Hash
  const [hashInput, setHashInput] = useState('Hello, Nirmaan Tools!');
  const [hashFiles, setHashFiles] = useState<File[]>([]);
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [hashing, setHashing] = useState(false);

  const doCopy = async (key: string, val: string) => {
    if (await copyToClipboard(val)) {
      setCopiedKey(key);
      onRun?.();
      setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  // Generate QR
  const qrPayload = useMemo(() => {
    if (qrMode === 'wifi') {
      return `WIFI:T:${wifiEnc};S:${escapeWifiQr(wifiSsid)};P:${wifiEnc === 'nopass' ? '' : escapeWifiQr(wifiPass)};;`;
    }
    if (qrMode === 'email') return `mailto:${qrText}`;
    if (qrMode === 'phone') return `tel:${qrText}`;
    return qrText;
  }, [qrMode, qrText, wifiSsid, wifiPass, wifiEnc]);

  useEffect(() => {
    if (slug !== 'qr-code-generator') return;
    if (!qrPayload.trim()) {
      setQrDataUrl('');
      setQrSvg('');
      return;
    }
    void QRCode.toDataURL(qrPayload, {
      width: qrSize,
      margin: 2,
      color: { dark: qrFg, light: qrBg },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
    void QRCode.toString(qrPayload, {
      type: 'svg',
      width: qrSize,
      margin: 2,
      color: { dark: qrFg, light: qrBg },
    })
      .then(setQrSvg)
      .catch(() => setQrSvg(''));
  }, [slug, qrPayload, qrSize, qrFg, qrBg]);

  // Decode QR from image
  useEffect(() => {
    if (slug !== 'qr-code-scanner' || scanFiles.length === 0) return;
    setScanError(null);
    setScanResult(null);
    const url = URL.createObjectURL(scanFiles[0]);
    const img = new Image();
    img.onload = () => {
      const maxDim = 2048;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = c.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return;
      }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      const decoded = jsQR(data.data, data.width, data.height);
      URL.revokeObjectURL(url);
      if (decoded?.data) {
        setScanResult(decoded.data);
        onRun?.();
      } else {
        setScanError('No QR code detected. Try a sharper, well-cropped image with good contrast.');
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setScanError('Could not load image file.');
    };
    img.src = url;
  }, [slug, scanFiles]);

  // Barcode rendering
  useEffect(() => {
    if (slug !== 'barcode-generator' || !barcodeRef.current) return;
    setBcError(null);
    if (!bcValue.trim()) {
      barcodeRef.current.replaceChildren();
      setBcError('Please enter a value to generate a barcode.');
      return;
    }
    try {
      JsBarcode(barcodeRef.current, bcValue, {
        format: bcFormat,
        lineColor: '#0f172a',
        background: '#ffffff',
        displayValue: true,
        width: 2,
        height: 80,
        margin: 12,
      });
    } catch {
      barcodeRef.current.replaceChildren();
      setBcError(`Value "${bcValue}" is not valid for ${bcFormat} format (e.g. EAN-13 requires 12 or 13 digits).`);
    }
  }, [slug, bcValue, bcFormat]);

  const togglePwOption = (
    current: boolean,
    checked: boolean,
    setter: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    const activeCount = [pwUpper, pwLower, pwNum, pwSym].filter(Boolean).length;
    if (current && !checked && activeCount <= 1) {
      setPwNotice('At least one character set must remain selected.');
      return;
    }
    setPwNotice(null);
    setter(checked);
  };

  const generatePassword = () => {
    let pool = '';
    if (pwUpper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (pwLower) pool += 'abcdefghijklmnopqrstuvwxyz';
    if (pwNum) pool += '0123456789';
    if (pwSym) pool += '!@#$%^&*()-_=+[]{}';
    if (!pool) {
      setPwNotice('Select at least one character set before generating a password.');
      return;
    }
    setPwNotice(null);
    let out = '';
    for (let i = 0; i < pwLen; i++) out += pool[secureRandInt(pool.length)];
    setPwValue(out);
    onRun?.();
  };

  const generatePassphrase = () => {
    const picked: string[] = [];
    for (let i = 0; i < ppWords; i++) picked.push(WORDS[secureRandInt(WORDS.length)]);
    if (ppNum) picked.push(String(secureRandInt(900) + 100));
    setPwValue(picked.join(ppSep));
    onRun?.();
  };

  const generateUuids = () => {
    const list: string[] = [];
    for (let i = 0; i < Math.max(1, Math.min(100, uuidCount)); i++) {
      let id: string = crypto.randomUUID();
      if (!uuidHyphen) id = id.replace(/-/g, '');
      if (uuidUpper) id = id.toUpperCase();
      list.push(id);
    }
    setUuidList(list);
    onRun?.();
  };

  const generateRandomNumbers = () => {
    if (!Number.isFinite(rnMin) || !Number.isFinite(rnMax)) {
      setRnNotice('Enter valid numeric Min and Max bounds.');
      setRnResults([]);
      return;
    }
    let lo = Math.trunc(rnMin);
    let hi = Math.trunc(rnMax);
    if (lo > hi) {
      setRnNotice(`Min (${lo}) was greater than Max (${hi}), so the bounds were swapped to ${hi}–${lo}.`);
      [lo, hi] = [hi, lo];
    } else {
      setRnNotice(null);
    }
    const span = hi - lo + 1;
    const count = rnUnique ? Math.min(rnCount, span, 200) : Math.min(rnCount, 200);
    const out: number[] = [];
    const seen = new Set<number>();
    while (out.length < count) {
      const val = lo + secureRandInt(span);
      if (rnUnique && seen.has(val)) continue;
      seen.add(val);
      out.push(val);
    }
    setRnResults(out);
    onRun?.();
  };

  const generateLorem = () => {
    const makeSentence = (wc: number) => {
      const w: string[] = [];
      for (let i = 0; i < wc; i++) w.push(LOREM_WORDS[i % LOREM_WORDS.length]);
      w[0] = w[0].charAt(0).toUpperCase() + w[0].slice(1);
      return w.join(' ') + '.';
    };
    if (loremMode === 'words') {
      const w: string[] = [];
      for (let i = 0; i < Math.min(500, Math.max(1, loremCount)); i++) w.push(LOREM_WORDS[i % LOREM_WORDS.length]);
      setLoremText(w.join(' '));
    } else if (loremMode === 'sentences') {
      setLoremText(Array.from({ length: Math.min(30, Math.max(1, loremCount)) }, (_, i) => makeSentence(10 + (i % 6))).join(' '));
    } else {
      setLoremText(
        Array.from({ length: Math.min(20, Math.max(1, loremCount)) }, () =>
          Array.from({ length: 4 }, (_, j) => makeSentence(11 + (j % 5))).join(' ')
        ).join('\n\n')
      );
    }
    onRun?.();
  };

  const computeHashes = async (bytes: ArrayBuffer) => {
    setHashing(true);
    try {
      const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
      const out: Record<string, string> = {};
      for (const algo of algos) {
        const digest = await crypto.subtle.digest(algo, bytes);
        out[algo] = Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      }
      setHashes(out);
      onRun?.();
    } finally {
      setHashing(false);
    }
  };

  useEffect(() => {
    if (slug === 'password-generator' && !pwValue) generatePassword();
    if (slug === 'passphrase-generator' && !pwValue) generatePassphrase();
    if (slug === 'uuid-generator' && uuidList.length === 0) generateUuids();
    if (slug === 'lorem-ipsum-generator' && !loremText) generateLorem();
    if (slug === 'hash-generator' && hashFiles.length === 0) {
      void computeHashes(new TextEncoder().encode(hashInput).buffer as ArrayBuffer);
    }
  }, [slug]);

  if (slug === 'qr-code-generator') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(['url', 'wifi', 'email', 'phone'] as const).map((m) => (
              <button key={m} type="button" onClick={() => setQrMode(m)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase ${qrMode === m ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
                {m}
              </button>
            ))}
          </div>

          {qrMode === 'wifi' ? (
            <div className="space-y-3">
              <label className="block space-y-1 text-sm"><span className="font-medium">Wi-Fi Name (SSID)</span><input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" /></label>
              <label className="block space-y-1 text-sm"><span className="font-medium">Password</span><input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" /></label>
              <select value={wifiEnc} onChange={(e) => setWifiEnc(e.target.value as typeof wifiEnc)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option value="WPA">WPA/WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">Open (no password)</option>
              </select>
            </div>
          ) : (
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{qrMode === 'url' ? 'URL or Text' : qrMode === 'email' ? 'Email Address' : 'Phone Number'}</span>
              <textarea rows={3} value={qrText} onChange={(e) => setQrText(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm" />
            </label>
          )}

          <div className="grid grid-cols-3 gap-3 text-sm">
            <label className="space-y-1"><span className="block font-medium text-xs">Foreground</span><input type="color" value={qrFg} onChange={(e) => setQrFg(e.target.value)} className="h-9 w-full rounded border border-slate-300 cursor-pointer" /></label>
            <label className="space-y-1"><span className="block font-medium text-xs">Background</span><input type="color" value={qrBg} onChange={(e) => setQrBg(e.target.value)} className="h-9 w-full rounded border border-slate-300 cursor-pointer" /></label>
            <label className="space-y-1"><span className="block font-medium text-xs">Size ({qrSize}px)</span><input type="number" min="160" max="1024" step="32" value={qrSize} onChange={(e) => setQrSize(Number(e.target.value) || 320)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono text-xs" /></label>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-4">
          {qrDataUrl ? (
            <>
              <img src={qrDataUrl} alt="Generated QR code" className="w-56 h-56 rounded-lg border border-slate-200 bg-white" />
              <div className="flex flex-wrap gap-2 justify-center">
                <a href={qrDataUrl} download="nirmaan-qrcode.png" onClick={() => onRun?.()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                  <Download className="w-4 h-4" /> PNG
                </a>
                <button type="button" onClick={() => { downloadText(qrSvg, 'nirmaan-qrcode.svg', 'image/svg+xml'); onRun?.(); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">
                  <Download className="w-4 h-4" /> SVG
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400">Enter text or a URL to generate a QR code.</p>
          )}
        </div>
      </div>
    );
  }

  if (slug === 'qr-code-scanner') {
    return (
      <div className="space-y-4">
        <DropZone accept="image/*" files={scanFiles} onFilesChange={setScanFiles} label="Upload a QR code image or screenshot" />
        {scanError && <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300">{scanError}</div>}
        {scanResult && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/25 p-4 space-y-3">
            <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Decoded Content</div>
            <div className="font-mono text-sm break-all text-slate-900 dark:text-white bg-white dark:bg-slate-900 rounded-lg p-3 border border-slate-200 dark:border-slate-700">{scanResult}</div>
            <button type="button" onClick={() => void doCopy('qr', scanResult)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">
              {copiedKey === 'qr' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copiedKey === 'qr' ? 'Copied' : 'Copy Text'}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (slug === 'barcode-generator') {
    const canDownload = Boolean(bcValue.trim()) && !bcError;
    const safeName = (bcValue || 'code').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'code';
    const downloadSvg = () => {
      if (!barcodeRef.current || !canDownload) return;
      const xml = new XMLSerializer().serializeToString(barcodeRef.current);
      downloadText(xml, `nirmaan-barcode-${safeName}.svg`, 'image/svg+xml');
      onRun?.();
    };
    const downloadPng = () => {
      if (!barcodeRef.current || !canDownload) return;
      const svgEl = barcodeRef.current;
      const xml = new XMLSerializer().serializeToString(svgEl);
      const vb = svgEl.viewBox.baseVal;
      const w = vb && vb.width ? vb.width : svgEl.getBoundingClientRect().width || 300;
      const h = vb && vb.height ? vb.height : svgEl.getBoundingClientRect().height || 120;
      const scale = 2;
      const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            if (blob) {
              downloadBlob(blob, `nirmaan-barcode-${safeName}.png`);
              onRun?.();
            }
          }, 'image/png');
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        setBcError('Unable to export PNG barcode. Please use Download SVG Barcode.');
      };
      img.src = url;
    };
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-sm"><span className="font-medium">Value / Digits</span><input value={bcValue} onChange={(e) => setBcValue(e.target.value)} placeholder="e.g. 123456789012" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
          <label className="space-y-1 text-sm">
            <span className="font-medium block">Barcode Format</span>
            <select value={bcFormat} onChange={(e) => setBcFormat(e.target.value as typeof bcFormat)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
              <option value="CODE128">CODE128 (alphanumeric)</option>
              <option value="EAN13">EAN-13 (12–13 digits)</option>
              <option value="UPC">UPC-A (11–12 digits)</option>
              <option value="CODE39">CODE39</option>
            </select>
          </label>
        </div>
        {bcError && <div role="alert" className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-sm text-red-700 dark:text-red-300">{bcError}</div>}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white p-6 flex justify-center overflow-x-auto min-h-[110px] items-center">
          <svg ref={barcodeRef} />
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={downloadSvg} disabled={!canDownload} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium">
            <Download className="w-4 h-4" /> Download SVG Barcode
          </button>
          <button type="button" onClick={downloadPng} disabled={!canDownload} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium">
            <Download className="w-4 h-4" /> Download PNG Barcode
          </button>
        </div>
      </div>
    );
  }

  if (slug === 'password-generator' || slug === 'passphrase-generator') {
    const pwPoolSize = (pwUpper ? 26 : 0) + (pwLower ? 26 : 0) + (pwNum ? 10 : 0) + (pwSym ? 18 : 0);
    const entropy = slug === 'password-generator'
      ? (pwPoolSize > 0 ? Math.round(pwLen * Math.log2(pwPoolSize)) : 0)
      : Math.round(ppWords * Math.log2(WORDS.length) + (ppNum ? 10 : 0));
    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 flex items-center justify-between gap-3">
          <code className="text-base sm:text-lg font-mono font-semibold break-all text-slate-900 dark:text-white">{pwValue}</code>
          <div className="flex gap-1.5 shrink-0">
            <button type="button" onClick={() => void doCopy('pw', pwValue)} className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700" aria-label="Copy password">
              {copiedKey === 'pw' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
            <button type="button" onClick={slug === 'password-generator' ? generatePassword : generatePassphrase} className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Regenerate">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          Estimated entropy: <strong>{entropy} bits</strong> ({entropy >= 80 ? 'Very strong' : entropy >= 60 ? 'Strong' : 'Moderate'})
        </div>
        {slug === 'password-generator' ? (
          <div className="space-y-3">
            <label className="block space-y-1 text-sm max-w-md">
              <div className="flex justify-between"><span>Length</span><span className="font-mono">{pwLen}</span></div>
              <input type="range" min="8" max="64" value={pwLen} onChange={(e) => setPwLen(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={pwUpper} onChange={(e) => togglePwOption(pwUpper, e.target.checked, setPwUpper)} /> Uppercase</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={pwLower} onChange={(e) => togglePwOption(pwLower, e.target.checked, setPwLower)} /> Lowercase</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={pwNum} onChange={(e) => togglePwOption(pwNum, e.target.checked, setPwNum)} /> Numbers</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={pwSym} onChange={(e) => togglePwOption(pwSym, e.target.checked, setPwSym)} /> Symbols</label>
            </div>
            {pwNotice && (
              <div role="alert" className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                {pwNotice}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-4 items-end text-sm">
            <label className="space-y-1"><span className="block font-medium">Words</span><input type="number" min="3" max="10" value={ppWords} onChange={(e) => setPpWords(Number(e.target.value) || 4)} className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
            <label className="space-y-1"><span className="block font-medium">Separator</span><input maxLength={3} value={ppSep} onChange={(e) => setPpSep(e.target.value)} className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
            <label className="inline-flex items-center gap-2 pb-2"><input type="checkbox" checked={ppNum} onChange={(e) => setPpNum(e.target.checked)} /> Append number</label>
          </div>
        )}
        <button type="button" onClick={slug === 'password-generator' ? generatePassword : generatePassphrase} className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
          Generate New
        </button>
      </div>
    );
  }

  if (slug === 'uuid-generator') {
    const joined = uuidList.join('\n');
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-4 items-end text-sm">
          <label className="space-y-1"><span className="block font-medium">Count (1–100)</span><input type="number" min="1" max="100" value={uuidCount} onChange={(e) => setUuidCount(Number(e.target.value) || 1)} className="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
          <label className="inline-flex items-center gap-2 pb-2"><input type="checkbox" checked={uuidHyphen} onChange={(e) => setUuidHyphen(e.target.checked)} /> Hyphens</label>
          <label className="inline-flex items-center gap-2 pb-2"><input type="checkbox" checked={uuidUpper} onChange={(e) => setUuidUpper(e.target.checked)} /> Uppercase</label>
          <button type="button" onClick={generateUuids} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">Generate UUIDs</button>
        </div>
        <textarea readOnly rows={8} value={joined} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-sm" />
        <button type="button" onClick={() => void doCopy('uuid', joined)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">
          {copiedKey === 'uuid' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copiedKey === 'uuid' ? 'Copied' : 'Copy All'}
        </button>
      </div>
    );
  }

  if (slug === 'random-number-generator') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <label className="space-y-1"><span className="block font-medium">Min</span><input type="number" value={rnMin} onChange={(e) => setRnMin(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span className="block font-medium">Max</span><input type="number" value={rnMax} onChange={(e) => setRnMax(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span className="block font-medium">Count</span><input type="number" min="1" max="200" value={rnCount} onChange={(e) => setRnCount(Number(e.target.value) || 1)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
          <label className="inline-flex items-center gap-2 pt-6"><input type="checkbox" checked={rnUnique} onChange={(e) => setRnUnique(e.target.checked)} /> Unique only</label>
        </div>
        <button type="button" onClick={generateRandomNumbers} className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">Pick Random Numbers</button>
        {rnNotice && (
          <div role="alert" className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
            {rnNotice}
          </div>
        )}
        {rnResults.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-5 flex flex-wrap gap-2.5">
            {rnResults.map((n, i) => (
              <span key={i} className="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-lg font-bold tabular-nums">{n}</span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (slug === 'lorem-ipsum-generator') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 items-end text-sm">
          <select value={loremMode} onChange={(e) => setLoremMode(e.target.value as typeof loremMode)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
            <option value="paragraphs">Paragraphs</option>
            <option value="sentences">Sentences</option>
            <option value="words">Words</option>
          </select>
          <input type="number" min="1" max="100" value={loremCount} onChange={(e) => setLoremCount(Number(e.target.value) || 1)} className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" />
          <button type="button" onClick={generateLorem} className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium">Generate</button>
          <button type="button" onClick={() => void doCopy('lorem', loremText)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium">
            {copiedKey === 'lorem' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} Copy
          </button>
        </div>
        <textarea readOnly rows={9} value={loremText} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm leading-relaxed" />
      </div>
    );
  }

  if (slug === 'gradient-generator') {
    const cssRule = gType === 'linear'
      ? `background: linear-gradient(${gAngle}deg, ${gColor1}, ${gColor2});`
      : `background: radial-gradient(circle, ${gColor1}, ${gColor2});`;
    return (
      <div className="space-y-5">
        <div
          className="h-52 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-inner"
          style={{
            background:
              gType === 'linear'
                ? `linear-gradient(${gAngle}deg, ${gColor1}, ${gColor2})`
                : `radial-gradient(circle, ${gColor1}, ${gColor2})`,
          }}
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <label className="space-y-1"><span className="block font-medium">Type</span><select value={gType} onChange={(e) => setGType(e.target.value as typeof gType)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"><option value="linear">Linear</option><option value="radial">Radial</option></select></label>
          <label className="space-y-1"><span className="block font-medium">Start Color</span><input type="color" value={gColor1} onChange={(e) => setGColor1(e.target.value)} className="h-9 w-full rounded border border-slate-300 cursor-pointer" /></label>
          <label className="space-y-1"><span className="block font-medium">End Color</span><input type="color" value={gColor2} onChange={(e) => setGColor2(e.target.value)} className="h-9 w-full rounded border border-slate-300 cursor-pointer" /></label>
          <label className="space-y-1"><span className="block font-medium">Angle ({gAngle}°)</span><input type="range" min="0" max="360" disabled={gType === 'radial'} value={gAngle} onChange={(e) => setGAngle(Number(e.target.value))} className="w-full accent-blue-600 mt-2" /></label>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 flex items-center justify-between gap-3">
          <code className="font-mono text-xs sm:text-sm break-all">{cssRule}</code>
          <button type="button" onClick={() => void doCopy('grad', cssRule)} className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium shrink-0">
            {copiedKey === 'grad' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
      </div>
    );
  }

  if (slug === 'color-palette-generator') {
    const [h, s, l] = hexToHsl(baseColor);
    const swatches =
      scheme === 'complementary'
        ? [hslToHex(h, s, Math.max(15, l - 20)), baseColor, hslToHex(h, s, Math.min(88, l + 22)), hslToHex(h + 180, s, l), hslToHex(h + 180, s, Math.min(85, l + 20))]
        : scheme === 'triadic'
        ? [baseColor, hslToHex(h + 120, s, l), hslToHex(h + 240, s, l), hslToHex(h + 120, Math.max(20, s - 15), Math.min(88, l + 22)), hslToHex(h + 240, Math.max(20, s - 15), Math.min(88, l + 22))]
        : scheme === 'monochrome'
        ? [18, 34, 50, 68, 84].map((ll) => hslToHex(h, s, ll))
        : [-40, -20, 0, 20, 40].map((dh) => hslToHex(h + dh, s, l));

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap gap-4 items-end text-sm">
          <label className="space-y-1"><span className="block font-medium">Base Color</span><input type="color" value={baseColor} onChange={(e) => setBaseColor(e.target.value)} className="h-10 w-16 rounded border border-slate-300 cursor-pointer" /></label>
          <select value={scheme} onChange={(e) => setScheme(e.target.value as typeof scheme)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5">
            <option value="analogous">Analogous</option>
            <option value="complementary">Complementary</option>
            <option value="triadic">Triadic</option>
            <option value="monochrome">Monochrome</option>
          </select>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {swatches.map((hex, i) => (
            <button key={`${hex}-${i}`} type="button" onClick={() => void doCopy(hex, hex)} className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden text-left hover:scale-[1.02] transition-transform">
              <div className="h-24 w-full" style={{ backgroundColor: hex }} />
              <div className="px-3 py-2 bg-white dark:bg-slate-900 font-mono text-xs font-semibold">{copiedKey === hex ? 'Copied!' : hex.toUpperCase()}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Hash generator
  return (
    <div className="space-y-5">
      <textarea
        rows={4}
        value={hashInput}
        onChange={(e) => setHashInput(e.target.value)}
        placeholder="Enter text to hash..."
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 text-sm font-mono"
      />
      <DropZone
        files={hashFiles}
        onFilesChange={(next) => {
          setHashFiles(next);
          if (next[0]) void next[0].arrayBuffer().then(computeHashes);
        }}
        label="Or drop any file to compute its SHA checksum locally"
      />
      <button
        type="button"
        onClick={() => void computeHashes(new TextEncoder().encode(hashInput).buffer as ArrayBuffer)}
        disabled={hashing}
        className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium"
      >
        {hashing && <Loader2 className="w-4 h-4 animate-spin" />} Compute Text Hashes
      </button>
      <div className="space-y-2">
        {Object.entries(hashes).map(([algo, digest]) => (
          <div key={algo} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">{algo}</span>
              <button type="button" onClick={() => void doCopy(algo, digest)} className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline">
                {copiedKey === algo ? 'Copied' : 'Copy'}
              </button>
            </div>
            <code className="font-mono text-xs break-all text-slate-900 dark:text-slate-100">{digest}</code>
          </div>
        ))}
      </div>
    </div>
  );
};
