import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument, PageSizes } from 'pdf-lib';
import JSZip from 'jszip';
import { Download, Loader2, Pipette, CheckCircle2, Copy, Check, RotateCw, FlipHorizontal2, FlipVertical2 } from 'lucide-react';
import { DropZone } from '../components/DropZone';
import { baseNameWithoutExt, copyToClipboard, downloadBlob, formatBytes } from '../lib/format';

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not load image file.'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Image export failed.'))),
      mime,
      quality
    );
  });
}

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([a-fA-F0-9]{6})$/.exec(hex.trim());
  if (!m) return [255, 255, 255];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
}

function rgbToHsl(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      case gn: h = (bn - rn) / d + 2; break;
      case bn: h = (rn - gn) / d + 4; break;
    }
    h /= 6;
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

export const ImageToolsEngine: React.FC<{ slug: string; onRun?: () => void }> = ({ slug, onRun }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultName, setResultName] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [origPreviewUrl, setOrigPreviewUrl] = useState<string | null>(null);
  const [origDims, setOrigDims] = useState<{ w: number; h: number } | null>(null);

  // Controls
  const [quality, setQuality] = useState(78);
  const [outFormat, setOutFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>(
    slug === 'jpg-to-png' ? 'image/png' : slug === 'png-to-jpg' ? 'image/jpeg' : 'image/webp'
  );
  const [maxWidth, setMaxWidth] = useState<string>('1920');
  const [targetW, setTargetW] = useState<string>('1200');
  const [targetH, setTargetH] = useState<string>('800');
  const [lockRatio, setLockRatio] = useState(true);
  const [bgFill, setBgFill] = useState('#ffffff');

  // Cropper state (normalized percentages 0..100)
  const [cropX, setCropX] = useState(10);
  const [cropY, setCropY] = useState(10);
  const [cropW, setCropW] = useState(80);
  const [cropH, setCropH] = useState(80);

  // Background remover state
  const [keyColor, setKeyColor] = useState('#ffffff');
  const [tolerance, setTolerance] = useState(32);
  const [feather, setFeather] = useState(14);
  const [floodMode, setFloodMode] = useState(true);
  const sampleCanvasRef = useRef<HTMLCanvasElement>(null);

  // Image to PDF state
  const [pageSize, setPageSize] = useState<'A4' | 'LETTER' | 'FIT'>('A4');
  const [margin, setMargin] = useState(24);

  // Rotate / Flip state
  const [rotDeg, setRotDeg] = useState<0 | 90 | 180 | 270>(90);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Filters state
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [blurPx, setBlurPx] = useState(0);

  // Base64 state
  const [base64DataUri, setBase64DataUri] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Color picker state
  const [pickedColor, setPickedColor] = useState<{ hex: string; rgb: string; hsl: string } | null>(null);
  const [pickedHistory, setPickedHistory] = useState<{ hex: string; rgb: string; hsl: string }[]>([]);
  const pickerCanvasRef = useRef<HTMLCanvasElement>(null);

  // Favicon state
  const [faviconSiteName, setFaviconSiteName] = useState('Nirmaan Tools');

  useEffect(() => {
    setFiles([]);
    setResultBlob(null);
    setError(null);
    setProgress(0);
    setOrigDims(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (origPreviewUrl) URL.revokeObjectURL(origPreviewUrl);
    setPreviewUrl(null);
    setOrigPreviewUrl(null);
    setOutFormat(slug === 'jpg-to-png' ? 'image/png' : slug === 'png-to-jpg' ? 'image/jpeg' : 'image/webp');
  }, [slug]);

  useEffect(() => {
    if (files.length === 0) {
      setOrigDims(null);
      if (origPreviewUrl) URL.revokeObjectURL(origPreviewUrl);
      setOrigPreviewUrl(null);
      return;
    }
    if (slug === 'image-to-pdf') return;
    const file = files[0];
    const url = URL.createObjectURL(file);
    setOrigPreviewUrl(url);
    void loadImage(file).then((img) => {
      setOrigDims({ w: img.naturalWidth, h: img.naturalHeight });
      setTargetW(String(img.naturalWidth));
      setTargetH(String(img.naturalHeight));

      if (slug === 'background-remover' && sampleCanvasRef.current) {
        const c = sampleCanvasRef.current;
        const scale = Math.min(1, 640 / img.naturalWidth);
        c.width = Math.max(1, Math.round(img.naturalWidth * scale));
        c.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, c.width, c.height);
          const p = ctx.getImageData(2, 2, 1, 1).data;
          setKeyColor(rgbToHex(p[0], p[1], p[2]));
        }
      }
      if (slug === 'color-picker-from-image' && pickerCanvasRef.current) {
        const c = pickerCanvasRef.current;
        const scale = Math.min(1, 720 / img.naturalWidth);
        c.width = Math.max(1, Math.round(img.naturalWidth * scale));
        c.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, c.width, c.height);
          const p = ctx.getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data;
          const initial = { hex: rgbToHex(p[0], p[1], p[2]), rgb: `rgb(${p[0]}, ${p[1]}, ${p[2]})`, hsl: rgbToHsl(p[0], p[1], p[2]) };
          setPickedColor(initial);
          setPickedHistory([initial]);
        }
      }

      if (slug === 'image-to-base64') {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') setBase64DataUri(reader.result);
        };
        reader.readAsDataURL(file);
      }
    }).catch(() => {});
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [files, slug]);

  const handlePickerClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = pickerCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const d = ctx.getImageData(Math.max(0, Math.min(c.width - 1, x)), Math.max(0, Math.min(c.height - 1, y)), 1, 1).data;
    const color = { hex: rgbToHex(d[0], d[1], d[2]), rgb: `rgb(${d[0]}, ${d[1]}, ${d[2]})`, hsl: rgbToHsl(d[0], d[1], d[2]) };
    setPickedColor(color);
    setPickedHistory((prev) => [color, ...prev.filter((item) => item.hex !== color.hex)].slice(0, 8));
    onRun?.();
  };

  const handleCopyStr = async (key: string, val: string) => {
    if (await copyToClipboard(val)) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  const handleSampleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = sampleCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const d = ctx.getImageData(Math.max(0, Math.min(c.width - 1, x)), Math.max(0, Math.min(c.height - 1, y)), 1, 1).data;
    setKeyColor(rgbToHex(d[0], d[1], d[2]));
  };

  const applyAspectPreset = (ratio: number | null) => {
    if (!origDims || !ratio) {
      setCropX(10); setCropY(10); setCropW(80); setCropH(80);
      return;
    }
    const imgRatio = origDims.w / origDims.h;
    if (imgRatio > ratio) {
      const wPct = Math.min(100, (ratio / imgRatio) * 80);
      setCropW(Math.round(wPct));
      setCropH(80);
      setCropX(Math.round((100 - wPct) / 2));
      setCropY(10);
    } else {
      const hPct = Math.min(100, (imgRatio / ratio) * 80);
      setCropW(80);
      setCropH(Math.round(hPct));
      setCropX(10);
      setCropY(Math.round((100 - hPct) / 2));
    }
  };

  const setResult = (blob: Blob, filename: string) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setResultBlob(blob);
    setResultName(filename);
    if (blob.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(blob));
    } else {
      setPreviewUrl(null);
    }
  };

  const process = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setError(null);
    setProgress(20);
    try {
      if (slug === 'image-to-pdf') {
        const pdfDoc = await PDFDocument.create();
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          setProgress(Math.round(20 + (i / files.length) * 65));
          const imgEl = await loadImage(f);
          const canvas = document.createElement('canvas');
          canvas.width = imgEl.naturalWidth;
          canvas.height = imgEl.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas unavailable');
          ctx.drawImage(imgEl, 0, 0);
          const isPng = f.type === 'image/png';
          const blob = await canvasToBlob(canvas, isPng ? 'image/png' : 'image/jpeg', 0.9);
          const bytes = new Uint8Array(await blob.arrayBuffer());
          const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);

          let pw = embedded.width + margin * 2;
          let ph = embedded.height + margin * 2;
          if (pageSize === 'A4') [pw, ph] = PageSizes.A4;
          if (pageSize === 'LETTER') [pw, ph] = PageSizes.Letter;

          const page = pdfDoc.addPage([pw, ph]);
          const maxW = Math.max(10, pw - margin * 2);
          const maxH = Math.max(10, ph - margin * 2);
          const scale = Math.min(maxW / embedded.width, maxH / embedded.height, 1);
          const dw = embedded.width * scale;
          const dh = embedded.height * scale;
          page.drawImage(embedded, {
            x: (pw - dw) / 2,
            y: (ph - dh) / 2,
            width: dw,
            height: dh,
          });
        }
        const pdfBytes = await pdfDoc.save();
        setResult(new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), 'nirmaan-images.pdf');
        setProgress(100);
        onRun?.();
        return;
      }

      const file = files[0];
      const img = await loadImage(file);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');
      setProgress(45);

      const baseName = baseNameWithoutExt(file.name);

      if (slug === 'image-compressor') {
        const mw = Math.max(100, parseInt(maxWidth, 10) || img.naturalWidth);
        const scale = img.naturalWidth > mw ? mw / img.naturalWidth : 1;
        canvas.width = Math.round(img.naturalWidth * scale);
        canvas.height = Math.round(img.naturalHeight * scale);
        if (outFormat === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const ext = outFormat === 'image/png' ? 'png' : outFormat === 'image/webp' ? 'webp' : 'jpg';
        const blob = await canvasToBlob(canvas, outFormat, quality / 100);
        setResult(blob, `${baseName}-compressed.${ext}`);
      } else if (slug === 'image-resizer') {
        const w = Math.max(1, parseInt(targetW, 10) || img.naturalWidth);
        const h = Math.max(1, parseInt(targetH, 10) || img.naturalHeight);
        canvas.width = w;
        canvas.height = h;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (outFormat === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        const ext = outFormat === 'image/png' ? 'png' : outFormat === 'image/webp' ? 'webp' : 'jpg';
        const blob = await canvasToBlob(canvas, outFormat, quality / 100);
        setResult(blob, `${baseName}-${w}x${h}.${ext}`);
      } else if (slug === 'image-cropper') {
        const sx = Math.round((cropX / 100) * img.naturalWidth);
        const sy = Math.round((cropY / 100) * img.naturalHeight);
        const sw = Math.max(1, Math.round((cropW / 100) * img.naturalWidth));
        const sh = Math.max(1, Math.round((cropH / 100) * img.naturalHeight));
        canvas.width = sw;
        canvas.height = sh;
        if (outFormat === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, sw, sh);
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        const ext = outFormat === 'image/png' ? 'png' : outFormat === 'image/webp' ? 'webp' : 'jpg';
        const blob = await canvasToBlob(canvas, outFormat, quality / 100);
        setResult(blob, `${baseName}-cropped.${ext}`);
      } else if (slug === 'jpg-to-png') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);
        const blob = await canvasToBlob(canvas, 'image/png', 1);
        setResult(blob, `${baseName}.png`);
      } else if (slug === 'png-to-jpg') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.fillStyle = bgFill;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const blob = await canvasToBlob(canvas, 'image/jpeg', quality / 100);
        setResult(blob, `${baseName}.jpg`);
      } else if (slug === 'webp-converter') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        if (outFormat === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        const ext = outFormat === 'image/png' ? 'png' : outFormat === 'image/webp' ? 'webp' : 'jpg';
        const blob = await canvasToBlob(canvas, outFormat, quality / 100);
        setResult(blob, `${baseName}.${ext}`);
      } else if (slug === 'background-remover') {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const [kr, kg, kb] = hexToRgb(keyColor);
        const tol = tolerance * 2.1;
        const feath = Math.max(1, feather * 1.8);

        const distAt = (idx: number) => {
          const dr = data[idx] - kr;
          const dg = data[idx + 1] - kg;
          const db = data[idx + 2] - kb;
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };

        if (floodMode) {
          const visited = new Uint8Array(w * h);
          const stack: number[] = [];
          const enqueue = (x: number, y: number) => {
            if (x < 0 || y < 0 || x >= w || y >= h) return;
            const p = y * w + x;
            if (visited[p]) return;
            visited[p] = 1;
            const d = distAt(p * 4);
            if (d <= tol + feath) stack.push(p);
          };
          for (let x = 0; x < w; x++) { enqueue(x, 0); enqueue(x, h - 1); }
          for (let y = 0; y < h; y++) { enqueue(0, y); enqueue(w - 1, y); }

          while (stack.length > 0) {
            const p = stack.pop()!;
            const idx = p * 4;
            const d = distAt(idx);
            if (d <= tol) {
              data[idx + 3] = 0;
              const x = p % w;
              const y = Math.floor(p / w);
              enqueue(x + 1, y);
              enqueue(x - 1, y);
              enqueue(x, y + 1);
              enqueue(x, y - 1);
            } else {
              const alphaFactor = Math.min(1, Math.max(0, (d - tol) / feath));
              data[idx + 3] = Math.round(data[idx + 3] * alphaFactor);
            }
          }
        } else {
          for (let i = 0; i < data.length; i += 4) {
            const d = distAt(i);
            if (d <= tol) {
              data[i + 3] = 0;
            } else if (d <= tol + feath) {
              const alphaFactor = (d - tol) / feath;
              data[i + 3] = Math.round(data[i + 3] * alphaFactor);
            }
          }
        }
        ctx.putImageData(imageData, 0, 0);
        const blob = await canvasToBlob(canvas, 'image/png', 1);
        setResult(blob, `${baseName}-nobg.png`);
      } else if (slug === 'image-rotator-flipper') {
        const swapDims = rotDeg === 90 || rotDeg === 270;
        canvas.width = swapDims ? img.naturalHeight : img.naturalWidth;
        canvas.height = swapDims ? img.naturalWidth : img.naturalHeight;
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotDeg * Math.PI) / 180);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        ctx.restore();
        const ext = outFormat === 'image/png' ? 'png' : outFormat === 'image/webp' ? 'webp' : 'jpg';
        const blob = await canvasToBlob(canvas, outFormat, quality / 100);
        setResult(blob, `${baseName}-transformed.${ext}`);
      } else if (slug === 'image-filters') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%) sepia(${sepia}%) blur(${blurPx}px)`;
        ctx.drawImage(img, 0, 0);
        ctx.filter = 'none';
        const ext = outFormat === 'image/png' ? 'png' : outFormat === 'image/webp' ? 'webp' : 'jpg';
        const blob = await canvasToBlob(canvas, outFormat, quality / 100);
        setResult(blob, `${baseName}-filtered.${ext}`);
      } else if (slug === 'favicon-generator') {
        const sizes = [16, 32, 48, 180, 512];
        const zip = new JSZip();
        for (const s of sizes) {
          const fc = document.createElement('canvas');
          fc.width = s;
          fc.height = s;
          const fctx = fc.getContext('2d')!;
          fctx.imageSmoothingEnabled = true;
          fctx.imageSmoothingQuality = 'high';
          fctx.drawImage(img, 0, 0, s, s);
          const pngBlob = await canvasToBlob(fc, 'image/png', 1);
          zip.file(s === 180 ? 'apple-touch-icon.png' : `favicon-${s}x${s}.png`, pngBlob);
        }
        const safeName = faviconSiteName.trim() || 'Website';
        const htmlSnippet = `<!-- Paste inside <head> of ${safeName} -->
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />`;
        zip.file('html-snippet.txt', htmlSnippet);
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        setResult(zipBlob, `${baseName}-favicons.zip`);
      }

      setProgress(100);
      onRun?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const savingsPct =
    resultBlob && files[0] && slug !== 'image-to-pdf'
      ? Math.round(((files[0].size - resultBlob.size) / files[0].size) * 100)
      : null;

  return (
    <div className="space-y-6">
      <DropZone
        accept={slug === 'jpg-to-png' ? '.jpg,.jpeg,image/jpeg' : slug === 'png-to-jpg' ? '.png,image/png' : 'image/*'}
        multiple={slug === 'image-to-pdf'}
        reorderable={slug === 'image-to-pdf'}
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          setResultBlob(null);
          setProgress(0);
        }}
        label={slug === 'image-to-pdf' ? 'Drop images here to combine into PDF' : 'Drop an image here or click to browse'}
      />

      {files.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-5 space-y-4">
          {slug === 'image-compressor' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium">Quality</span>
                  <span className="font-mono text-xs text-slate-500">{quality}%</span>
                </div>
                <input type="range" min="15" max="98" value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium block">Output format</span>
                <select value={outFormat} onChange={(e) => setOutFormat(e.target.value as typeof outFormat)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="image/webp">WebP (smallest)</option>
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/png">PNG (lossless)</option>
                </select>
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium block">Max width (px)</span>
                <input type="number" value={maxWidth} onChange={(e) => setMaxWidth(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
              </label>
            </div>
          )}

          {slug === 'image-resizer' && (
            <div className="space-y-3">
              {origDims && <p className="text-xs text-slate-500 tabular-nums">Original size: {origDims.w} × {origDims.h} px</p>}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Width (px)</span>
                  <input
                    type="number"
                    value={targetW}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTargetW(val);
                      if (lockRatio && origDims && Number(val) > 0) {
                        setTargetH(String(Math.round((Number(val) / origDims.w) * origDims.h)));
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Height (px)</span>
                  <input
                    type="number"
                    value={targetH}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTargetH(val);
                      if (lockRatio && origDims && Number(val) > 0) {
                        setTargetW(String(Math.round((Number(val) / origDims.h) * origDims.w)));
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Format</span>
                  <select value={outFormat} onChange={(e) => setOutFormat(e.target.value as typeof outFormat)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                    <option value="image/webp">WebP</option>
                    <option value="image/jpeg">JPG</option>
                    <option value="image/png">PNG</option>
                  </select>
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} className="rounded" />
                Lock aspect ratio
              </label>
            </div>
          )}

          {slug === 'image-cropper' && origPreviewUrl && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Free', ratio: null },
                  { label: '1:1 Square', ratio: 1 },
                  { label: '4:3', ratio: 4 / 3 },
                  { label: '16:9', ratio: 16 / 9 },
                  { label: '9:16', ratio: 9 / 16 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyAspectPreset(preset.ratio)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:border-blue-500"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="relative inline-block max-w-full rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-900">
                <img src={origPreviewUrl} alt="Crop source preview" className="max-h-[340px] max-w-full w-auto h-auto block opacity-50" />
                <div
                  className="absolute border-2 border-blue-500 bg-transparent shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] pointer-events-none"
                  style={{ left: `${cropX}%`, top: `${cropY}%`, width: `${cropW}%`, height: `${cropH}%` }}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <label className="space-y-1">
                  <span>Left ({cropX}%)</span>
                  <input type="range" min="0" max={Math.max(0, 95 - cropW)} value={cropX} onChange={(e) => setCropX(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
                <label className="space-y-1">
                  <span>Top ({cropY}%)</span>
                  <input type="range" min="0" max={Math.max(0, 95 - cropH)} value={cropY} onChange={(e) => setCropY(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
                <label className="space-y-1">
                  <span>Width ({cropW}%)</span>
                  <input type="range" min="5" max={100 - cropX} value={cropW} onChange={(e) => setCropW(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
                <label className="space-y-1">
                  <span>Height ({cropH}%)</span>
                  <input type="range" min="5" max={100 - cropY} value={cropH} onChange={(e) => setCropH(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
              </div>
            </div>
          )}

          {slug === 'png-to-jpg' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-sm">
                <span className="font-medium block">Background fill color</span>
                <div className="flex items-center gap-2">
                  <input type="color" value={bgFill} onChange={(e) => setBgFill(e.target.value)} className="h-9 w-12 rounded border border-slate-300 cursor-pointer" />
                  <input type="text" value={bgFill} onChange={(e) => setBgFill(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-mono w-28" />
                </div>
              </label>
              <label className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium">JPEG Quality</span>
                  <span className="font-mono text-xs text-slate-500">{quality}%</span>
                </div>
                <input type="range" min="20" max="100" value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
            </div>
          )}

          {slug === 'webp-converter' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-sm">
                <span className="font-medium block">Target format</span>
                <select value={outFormat} onChange={(e) => setOutFormat(e.target.value as typeof outFormat)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="image/webp">WebP</option>
                  <option value="image/jpeg">JPG</option>
                  <option value="image/png">PNG</option>
                </select>
              </label>
              <label className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium">Quality</span>
                  <span className="font-mono text-xs text-slate-500">{quality}%</span>
                </div>
                <input type="range" min="20" max="100" value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
            </div>
          )}

          {slug === 'background-remover' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Pipette className="w-3.5 h-3.5 text-blue-600" /> Click anywhere on the background in the image below to sample the exact color to remove.
              </p>
              <canvas
                ref={sampleCanvasRef}
                onClick={handleSampleClick}
                className="max-h-[280px] max-w-full w-auto h-auto block rounded-lg border border-slate-300 dark:border-slate-700 cursor-crosshair bg-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1 text-sm">
                  <span className="font-medium block">Target background color</span>
                  <div className="flex items-center gap-2">
                    <input type="color" value={keyColor} onChange={(e) => setKeyColor(e.target.value)} className="h-9 w-12 rounded border border-slate-300 cursor-pointer" />
                    <span className="font-mono text-xs">{keyColor}</span>
                  </div>
                </label>
                <label className="space-y-1 text-sm">
                  <div className="flex justify-between"><span className="font-medium">Tolerance</span><span className="font-mono text-xs">{tolerance}</span></div>
                  <input type="range" min="5" max="90" value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
                <label className="space-y-1 text-sm">
                  <div className="flex justify-between"><span className="font-medium">Edge Feather</span><span className="font-mono text-xs">{feather}</span></div>
                  <input type="range" min="0" max="45" value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="w-full accent-violet-600" />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={floodMode} onChange={(e) => setFloodMode(e.target.checked)} className="rounded" />
                Edge flood-fill only (preserves matching colors inside the subject)
              </label>
            </div>
          )}

          {slug === 'image-to-pdf' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1 text-sm">
                <span className="font-medium block">Page size</span>
                <select value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="A4">A4</option>
                  <option value="LETTER">US Letter</option>
                  <option value="FIT">Fit image dimensions</option>
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium block">Page margin (pt)</span>
                <input type="number" min="0" max="80" value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
              </label>
            </div>
          )}

          {slug === 'image-rotator-flipper' && origPreviewUrl && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {([0, 90, 180, 270] as const).map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => setRotDeg(deg)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${rotDeg === deg ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                  >
                    <RotateCw className="w-3.5 h-3.5" /> {deg}°
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${flipH ? 'bg-violet-600 border-violet-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip H
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${flipV ? 'bg-violet-600 border-violet-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  <FlipVertical2 className="w-3.5 h-3.5" /> Flip V
                </button>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 p-4 flex justify-center overflow-hidden">
                <img
                  src={origPreviewUrl}
                  alt="Transform preview"
                  className="max-h-[260px] max-w-full w-auto h-auto transition-transform"
                  style={{ transform: `rotate(${rotDeg}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})` }}
                />
              </div>
            </div>
          )}

          {slug === 'image-filters' && origPreviewUrl && (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 p-4 flex justify-center">
                <img
                  src={origPreviewUrl}
                  alt="Filter preview"
                  className="max-h-[280px] max-w-full w-auto h-auto rounded"
                  style={{ filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%) sepia(${sepia}%) blur(${blurPx}px)` }}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <label className="space-y-1"><span>Brightness ({brightness}%)</span><input type="range" min="20" max="200" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-blue-600" /></label>
                <label className="space-y-1"><span>Contrast ({contrast}%)</span><input type="range" min="20" max="200" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-blue-600" /></label>
                <label className="space-y-1"><span>Saturation ({saturate}%)</span><input type="range" min="0" max="250" value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="w-full accent-violet-600" /></label>
                <label className="space-y-1"><span>Grayscale ({grayscale}%)</span><input type="range" min="0" max="100" value={grayscale} onChange={(e) => setGrayscale(Number(e.target.value))} className="w-full accent-slate-600" /></label>
                <label className="space-y-1"><span>Sepia ({sepia}%)</span><input type="range" min="0" max="100" value={sepia} onChange={(e) => setSepia(Number(e.target.value))} className="w-full accent-amber-600" /></label>
                <label className="space-y-1"><span>Blur ({blurPx}px)</span><input type="range" min="0" max="12" value={blurPx} onChange={(e) => setBlurPx(Number(e.target.value))} className="w-full accent-blue-600" /></label>
              </div>
              <button
                type="button"
                onClick={() => { setBrightness(100); setContrast(100); setSaturate(100); setGrayscale(0); setSepia(0); setBlurPx(0); }}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Reset all filters
              </button>
            </div>
          )}

          {slug === 'image-to-base64' && base64DataUri && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Original file: {formatBytes(files[0].size)} · Base64 string length: {base64DataUri.length.toLocaleString()} chars
              </p>
              <textarea readOnly rows={6} value={base64DataUri} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs font-mono break-all" />
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => handleCopyStr('b64', base64DataUri)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium">
                  {copiedKey === 'b64' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy Data URI
                </button>
                <button type="button" onClick={() => handleCopyStr('css', `background-image: url("${base64DataUri}");`)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">
                  {copiedKey === 'css' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy CSS url()
                </button>
                <button type="button" onClick={() => handleCopyStr('img', `<img src="${base64DataUri}" alt="" />`)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">
                  {copiedKey === 'img' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy HTML &lt;img&gt;
                </button>
              </div>
            </div>
          )}

          {slug === 'color-picker-from-image' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Pipette className="w-3.5 h-3.5 text-blue-600" /> Click anywhere on the image to inspect and copy exact pixel colors.
              </p>
              <canvas ref={pickerCanvasRef} onClick={handlePickerClick} className="max-h-[340px] max-w-full w-auto h-auto block rounded-lg border border-slate-300 dark:border-slate-700 cursor-crosshair bg-white" />
              {pickedColor && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                  <div className="h-14 rounded-xl border border-slate-300 dark:border-slate-700" style={{ backgroundColor: pickedColor.hex }} />
                  {(['hex', 'rgb', 'hsl'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => handleCopyStr(fmt, pickedColor[fmt])}
                      className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 hover:border-blue-500"
                    >
                      <div className="text-[11px] uppercase text-slate-400 flex items-center justify-between">
                        <span>{fmt}</span>
                        {copiedKey === fmt ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      </div>
                      <div className="text-xs font-mono font-semibold text-slate-900 dark:text-white mt-0.5 truncate">{pickedColor[fmt]}</div>
                    </button>
                  ))}
                </div>
              )}
              {pickedHistory.length > 1 && (
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-xs text-slate-500">Recent:</span>
                  {pickedHistory.map((item) => (
                    <button
                      key={item.hex}
                      type="button"
                      onClick={() => setPickedColor(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-mono"
                    >
                      <span className="w-3.5 h-3.5 rounded-sm border border-black/10" style={{ backgroundColor: item.hex }} />
                      {item.hex}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {slug === 'favicon-generator' && (
            <div className="space-y-2 max-w-sm">
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Website name (for HTML snippet comment)</span>
                <input type="text" value={faviconSiteName} onChange={(e) => setFaviconSiteName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400">Generates PNG icons at 16×16, 32×32, 48×48, 180×180 (Apple Touch), and 512×512 plus an HTML &lt;link&gt; snippet inside one ZIP.</p>
            </div>
          )}

          {slug !== 'image-to-base64' && slug !== 'color-picker-from-image' && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={process}
                disabled={processing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium transition-colors"
              >
                {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {processing ? 'Processing...' : slug === 'image-to-pdf' ? 'Generate PDF' : slug === 'favicon-generator' ? 'Generate Favicon ZIP' : 'Process Image'}
              </button>
            </div>
          )}

          {processing && (
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {resultBlob && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/25 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{resultName}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  {formatBytes(resultBlob.size)}
                  {savingsPct !== null && (
                    <span className="ml-2 font-medium text-emerald-700 dark:text-emerald-400">
                      {savingsPct >= 0 ? `(${savingsPct}% smaller)` : `(${Math.abs(savingsPct)}% larger)`}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => downloadBlob(resultBlob, resultName)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
            >
              <Download className="w-4 h-4" /> Download Result
            </button>
          </div>
          {previewUrl && (
            <div
              className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 inline-block max-w-full"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
                backgroundSize: '16px 16px',
                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              }}
            >
              <img src={previewUrl} alt="Processed result preview" className="max-h-[320px] max-w-full w-auto h-auto block" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
