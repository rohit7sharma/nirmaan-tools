import React, { useEffect, useState } from 'react';
import { PDFDocument, PageSizes, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from 'docx';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { createWorker } from 'tesseract.js';
import { Download, Loader2, CheckCircle2, ShieldAlert, Copy } from 'lucide-react';
import { DropZone } from '../components/DropZone';
import { baseNameWithoutExt, copyToClipboard, downloadBlob, downloadText, formatBytes, parsePageRangeClient } from '../lib/format';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function hexToPdfRgb(hex: string) {
  const m = /^#?([a-fA-F0-9]{6})$/.exec(hex.trim());
  if (!m) return rgb(0.145, 0.388, 0.922);
  const v = parseInt(m[1], 16);
  return rgb(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
}

function wrapText(text: string, font: Awaited<ReturnType<PDFDocument['embedFont']>>, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const clean = w.replace(/[^\x20-\x7E]/g, '');
    if (!clean) continue;
    const candidate = line ? `${line} ${clean}` : clean;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = clean;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export const PdfToolsEngine: React.FC<{ slug: string; onRun?: () => void }> = ({ slug, onRun }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultName, setResultName] = useState('');
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [jpgPreviews, setJpgPreviews] = useState<{ name: string; url: string; blob: Blob }[]>([]);

  // Options
  const [splitMode, setSplitMode] = useState<'range' | 'all'>('range');
  const [pageRange, setPageRange] = useState('1-2');
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);
  const [compressProfile, setCompressProfile] = useState<'light' | 'balanced' | 'max'>('balanced');
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmOpacity, setWmOpacity] = useState(0.28);
  const [wmSize, setWmSize] = useState(44);
  const [wmAngle, setWmAngle] = useState(35);
  const [wmColor, setWmColor] = useState('#2563EB');
  const [jpgScale, setJpgScale] = useState(1.8);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [authorizedConfirm, setAuthorizedConfirm] = useState(false);
  const [ocrMaxPages, setOcrMaxPages] = useState(3);
  const [pageSize, setPageSize] = useState<'A4' | 'LETTER'>('A4');
  const [pageNumPos, setPageNumPos] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [pageNumFormat, setPageNumFormat] = useState<'page-of' | 'number-only'>('page-of');
  const [pageNumSize, setPageNumSize] = useState(11);
  const [pageNumStart, setPageNumStart] = useState(1);
  const [deletePagesInput, setDeletePagesInput] = useState('1');
  const [reorderInput, setReorderInput] = useState('');
  const [compressNotice, setCompressNotice] = useState<string | null>(null);

  useEffect(() => {
    setFiles([]);
    setResultBlob(null);
    setError(null);
    setCompressNotice(null);
    setProgress(0);
    setStatusText('');
    setPageCount(null);
    setExtractedText('');
    jpgPreviews.forEach((p) => URL.revokeObjectURL(p.url));
    setJpgPreviews([]);
  }, [slug]);

  useEffect(() => {
    if (files.length === 0 || !files[0].name.toLowerCase().endsWith('.pdf') || slug === 'unlock-pdf') {
      setPageCount(null);
      return;
    }
    void (async () => {
      try {
        const buf = await files[0].arrayBuffer();
        const doc = await PDFDocument.load(buf);
        const count = doc.getPageCount();
        setPageCount(count);
        setPageRange(count > 1 ? `1-${Math.min(2, count)}` : '1');
        setDeletePagesInput('1');
        setReorderInput(Array.from({ length: count }, (_, i) => i + 1).reverse().join(', '));
      } catch {
        setPageCount(null);
      }
    })();
  }, [files, slug]);

  const acceptForSlug =
    slug === 'word-to-pdf'
      ? '.docx'
      : slug === 'jpg-to-pdf'
      ? '.jpg,.jpeg,.png,.webp,image/*'
      : slug === 'pdf-ocr'
      ? '.pdf,.png,.jpg,.jpeg,.webp'
      : '.pdf';

  const process = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setError(null);
    setResultBlob(null);
    setExtractedText('');
    jpgPreviews.forEach((p) => URL.revokeObjectURL(p.url));
    setJpgPreviews([]);
    setProgress(10);
    setStatusText('Reading document...');

    try {
      const first = files[0];
      const baseName = baseNameWithoutExt(first.name);

      if (slug === 'merge-pdf') {
        if (files.length < 2) throw new Error('Please upload at least two PDF files to merge.');
        setStatusText('Merging PDFs...');
        const merged = await PDFDocument.create();
        for (let i = 0; i < files.length; i++) {
          const buf = await files[i].arrayBuffer();
          const src = await PDFDocument.load(buf);
          const copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach((p) => merged.addPage(p));
          setProgress(20 + Math.round(((i + 1) / files.length) * 70));
        }
        const out = await merged.save();
        setResultBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }));
        setResultName('nirmaan-merged.pdf');
      } else if (slug === 'split-pdf') {
        const buf = await first.arrayBuffer();
        const src = await PDFDocument.load(buf);
        const total = src.getPageCount();
        if (splitMode === 'all') {
          const zip = new JSZip();
          for (let i = 0; i < total; i++) {
            const single = await PDFDocument.create();
            const [p] = await single.copyPages(src, [i]);
            single.addPage(p);
            zip.file(`${baseName}-page-${i + 1}.pdf`, await single.save());
            setProgress(15 + Math.round(((i + 1) / total) * 75));
          }
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          setResultBlob(zipBlob);
          setResultName(`${baseName}-split-pages.zip`);
        } else {
          const indices = parsePageRangeClient(pageRange, total);
          if (indices.length === 0) throw new Error(`Invalid page range. Enter numbers between 1 and ${total}.`);
          const outDoc = await PDFDocument.create();
          const copied = await outDoc.copyPages(src, indices);
          copied.forEach((p) => outDoc.addPage(p));
          const bytes = await outDoc.save();
          setResultBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }));
          setResultName(`${baseName}-extracted.pdf`);
        }
      } else if (slug === 'rotate-pdf') {
        const buf = await first.arrayBuffer();
        const src = await PDFDocument.load(buf);
        const total = src.getPageCount();
        const targets = pageRange.trim() ? parsePageRangeClient(pageRange, total) : Array.from({ length: total }, (_, i) => i);
        targets.forEach((idx) => {
          const page = src.getPage(idx);
          const cur = page.getRotation().angle;
          page.setRotation(degrees((cur + rotateAngle) % 360));
        });
        const out = await src.save();
        setResultBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }));
        setResultName(`${baseName}-rotated.pdf`);
      } else if (slug === 'add-pdf-watermark') {
        if (!wmText.trim()) throw new Error('Enter watermark text.');
        const buf = await first.arrayBuffer();
        const src = await PDFDocument.load(buf);
        const font = await src.embedFont(StandardFonts.HelveticaBold);
        const color = hexToPdfRgb(wmColor);
        const pages = src.getPages();
        pages.forEach((page, i) => {
          const { width, height } = page.getSize();
          const tw = font.widthOfTextAtSize(wmText.trim(), wmSize);
          page.drawText(wmText.trim(), {
            x: Math.max(24, (width - tw * Math.cos((wmAngle * Math.PI) / 180)) / 2),
            y: height / 2,
            size: wmSize,
            font,
            color,
            opacity: wmOpacity,
            rotate: degrees(wmAngle),
          });
          setProgress(20 + Math.round(((i + 1) / pages.length) * 70));
        });
        const out = await src.save();
        setResultBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }));
        setResultName(`${baseName}-watermarked.pdf`);
      } else if (slug === 'jpg-to-pdf') {
        const outDoc = await PDFDocument.create();
        const [pw, ph] = pageSize === 'LETTER' ? PageSizes.Letter : PageSizes.A4;
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const url = URL.createObjectURL(f);
          const imgEl = await new Promise<HTMLImageElement>((res, rej) => {
            const el = new Image();
            el.onload = () => { URL.revokeObjectURL(url); res(el); };
            el.onerror = () => { URL.revokeObjectURL(url); rej(new Error(`Could not read ${f.name}`)); };
            el.src = url;
          });
          const canvas = document.createElement('canvas');
          canvas.width = imgEl.naturalWidth;
          canvas.height = imgEl.naturalHeight;
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(imgEl, 0, 0);
          const jpegBlob = await new Promise<Blob>((res, rej) =>
            canvas.toBlob((b) => (b ? res(b) : rej(new Error('Encoding failed'))), 'image/jpeg', 0.9)
          );
          const embedded = await outDoc.embedJpg(new Uint8Array(await jpegBlob.arrayBuffer()));
          const page = outDoc.addPage([pw, ph]);
          const scale = Math.min((pw - 40) / embedded.width, (ph - 40) / embedded.height, 1);
          const dw = embedded.width * scale;
          const dh = embedded.height * scale;
          page.drawImage(embedded, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
          setProgress(15 + Math.round(((i + 1) / files.length) * 75));
        }
        const out = await outDoc.save();
        setResultBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }));
        setResultName('nirmaan-photos.pdf');
      } else if (slug === 'pdf-to-jpg') {
        const buf = await first.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        const zip = new JSZip();
        const rendered: { name: string; url: string; blob: Blob }[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          setStatusText(`Rendering page ${i} of ${pdf.numPages}...`);
          const page = await pdf.getPage(i);
          const vp = page.getViewport({ scale: jpgScale });
          const canvas = document.createElement('canvas');
          canvas.width = vp.width;
          canvas.height = vp.height;
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
          const blob = await new Promise<Blob>((res, rej) =>
            canvas.toBlob((b) => (b ? res(b) : rej(new Error('Render failed'))), 'image/jpeg', 0.88)
          );
          const name = `${baseName}-page-${i}.jpg`;
          zip.file(name, blob);
          rendered.push({ name, url: URL.createObjectURL(blob), blob });
          setProgress(Math.round((i / pdf.numPages) * 90));
        }
        setJpgPreviews(rendered);
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        setResultBlob(zipBlob);
        setResultName(`${baseName}-images.zip`);
      } else if (slug === 'compress-pdf') {
        const scale = compressProfile === 'light' ? 1.5 : compressProfile === 'balanced' ? 1.15 : 0.85;
        const q = compressProfile === 'light' ? 0.78 : compressProfile === 'balanced' ? 0.58 : 0.42;
        const buf = await first.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        const outDoc = await PDFDocument.create();
        for (let i = 1; i <= pdf.numPages; i++) {
          setStatusText(`Compressing page ${i} of ${pdf.numPages}...`);
          const page = await pdf.getPage(i);
          const origVp = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = vp.width;
          canvas.height = vp.height;
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
          const jpegBlob = await new Promise<Blob>((res, rej) =>
            canvas.toBlob((b) => (b ? res(b) : rej(new Error('JPEG failed'))), 'image/jpeg', q)
          );
          const img = await outDoc.embedJpg(new Uint8Array(await jpegBlob.arrayBuffer()));
          const outPage = outDoc.addPage([origVp.width, origVp.height]);
          outPage.drawImage(img, { x: 0, y: 0, width: origVp.width, height: origVp.height });
          setProgress(Math.round((i / pdf.numPages) * 90));
        }
        const outBytes = await outDoc.save();
        if (outBytes.byteLength >= first.size) {
          setCompressNotice(
            `This PDF is already well-optimized: compressed output (${formatBytes(outBytes.byteLength)}) was not smaller than the original (${formatBytes(first.size)}), so your original file was retained.`
          );
          setResultBlob(first);
          setResultName(`${baseName}-original.pdf`);
        } else {
          setCompressNotice(null);
          setResultBlob(new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }));
          setResultName(`${baseName}-compressed.pdf`);
        }
      } else if (slug === 'pdf-to-word') {
        const buf = await first.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        const docParagraphs: Paragraph[] = [];
        const previewLines: string[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          setStatusText(`Extracting text from page ${i} of ${pdf.numPages}...`);
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const pageText = content.items
            .map((item) => ('str' in item ? item.str : ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
          docParagraphs.push(new Paragraph({ text: `Page ${i}`, heading: HeadingLevel.HEADING_2 }));
          docParagraphs.push(new Paragraph({ children: [new TextRun(pageText || '(No selectable text found on this page — try PDF OCR for scanned documents.)')] }));
          previewLines.push(`--- Page ${i} ---\n${pageText}`);
          setProgress(Math.round((i / pdf.numPages) * 85));
        }
        setExtractedText(previewLines.join('\n\n'));
        const docxFile = new Document({ sections: [{ children: docParagraphs }] });
        const blob = await Packer.toBlob(docxFile);
        setResultBlob(blob);
        setResultName(`${baseName}.docx`);
      } else if (slug === 'word-to-pdf') {
        const buf = await first.arrayBuffer();
        setStatusText('Reading Word document...');
        const { value: rawText } = await mammoth.extractRawText({ arrayBuffer: buf });
        const text = rawText.trim() || '(Document appears empty)';
        setExtractedText(text.slice(0, 2000));
        const outDoc = await PDFDocument.create();
        const font = await outDoc.embedFont(StandardFonts.Helvetica);
        const [pw, ph] = pageSize === 'LETTER' ? PageSizes.Letter : PageSizes.A4;
        const margin = 48;
        const size = 11;
        const lineH = 16;
        let page = outDoc.addPage([pw, ph]);
        let y = ph - margin;
        for (const para of text.split(/\n+/)) {
          const lines = wrapText(para, font, size, pw - margin * 2);
          for (const line of lines) {
            if (y < margin + lineH) {
              page = outDoc.addPage([pw, ph]);
              y = ph - margin;
            }
            page.drawText(line, { x: margin, y, size, font, color: rgb(0.1, 0.12, 0.18) });
            y -= lineH;
          }
          y -= 8;
        }
        const out = await outDoc.save();
        setResultBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }));
        setResultName(`${baseName}.pdf`);
      } else if (slug === 'pdf-to-excel') {
        const buf = await first.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        const allRows: string[][] = [['Page', 'Line', 'Content']];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const lineMap = new Map<number, { x: number; str: string }[]>();
          for (const item of content.items) {
            if (!('str' in item) || !item.str.trim()) continue;
            const yKey = Math.round(item.transform[5] / 4) * 4;
            const list = lineMap.get(yKey) || [];
            list.push({ x: item.transform[4], str: item.str.trim() });
            lineMap.set(yKey, list);
          }
          const sortedYs = Array.from(lineMap.keys()).sort((a, b) => b - a);
          sortedYs.forEach((yk, rowIdx) => {
            const cells = lineMap.get(yk)!.sort((a, b) => a.x - b.x).map((c) => c.str);
            allRows.push([String(i), String(rowIdx + 1), ...cells]);
          });
          setProgress(Math.round((i / pdf.numPages) * 85));
        }
        const ws = XLSX.utils.aoa_to_sheet(allRows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Extracted');
        const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        setResultBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
        setResultName(`${baseName}.xlsx`);
      } else if (slug === 'unlock-pdf') {
        if (!authorizedConfirm) throw new Error('Please confirm you own or are legally authorized to unlock this PDF.');
        if (!unlockPassword) throw new Error('Enter the valid document password to export an unlocked copy.');
        const buf = await first.arrayBuffer();
        setStatusText('Decrypting with supplied password...');
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf), password: unlockPassword }).promise;
        const outDoc = await PDFDocument.create();
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const origVp = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: 1.8 });
          const canvas = document.createElement('canvas');
          canvas.width = vp.width;
          canvas.height = vp.height;
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
          const jpgBlob = await new Promise<Blob>((res, rej) =>
            canvas.toBlob((b) => (b ? res(b) : rej(new Error('Render failed'))), 'image/jpeg', 0.9)
          );
          const img = await outDoc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
          const outPage = outDoc.addPage([origVp.width, origVp.height]);
          outPage.drawImage(img, { x: 0, y: 0, width: origVp.width, height: origVp.height });
          setProgress(Math.round((i / pdf.numPages) * 90));
        }
        const out = await outDoc.save();
        setResultBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }));
        setResultName(`${baseName}-unlocked.pdf`);
      } else if (slug === 'pdf-ocr') {
        setStatusText('Loading Tesseract OCR engine...');
        const worker = await createWorker('eng');
        let fullText = '';
        if (first.type.startsWith('image/')) {
          const { data } = await worker.recognize(first);
          fullText = data.text.trim();
        } else {
          const buf = await first.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
          const limitPages = Math.min(pdf.numPages, ocrMaxPages);
          for (let i = 1; i <= limitPages; i++) {
            setStatusText(`Running OCR on page ${i} of ${limitPages}...`);
            const page = await pdf.getPage(i);
            const vp = page.getViewport({ scale: 1.8 });
            const canvas = document.createElement('canvas');
            canvas.width = vp.width;
            canvas.height = vp.height;
            const ctx = canvas.getContext('2d')!;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
            const { data } = await worker.recognize(canvas);
            fullText += `--- Page ${i} ---\n${data.text.trim()}\n\n`;
            setProgress(Math.round((i / limitPages) * 92));
          }
        }
        await worker.terminate();
        setExtractedText(fullText.trim() || '(No readable text detected.)');
        setResultBlob(new Blob([fullText], { type: 'text/plain;charset=utf-8' }));
        setResultName(`${baseName}-ocr.txt`);
      } else if (slug === 'add-page-numbers-pdf') {
        const buf = await first.arrayBuffer();
        const src = await PDFDocument.load(buf);
        const font = await src.embedFont(StandardFonts.Helvetica);
        const pages = src.getPages();
        const total = pages.length;
        const startOffset = Math.max(1, pageNumStart);
        pages.forEach((page, i) => {
          const { width, height } = page.getSize();
          const num = startOffset + i;
          const label = pageNumFormat === 'page-of' ? `Page ${num} of ${total + startOffset - 1}` : String(num);
          const tw = font.widthOfTextAtSize(label, pageNumSize);
          let x = (width - tw) / 2;
          let y = 24;
          if (pageNumPos === 'bottom-right') {
            x = Math.max(20, width - tw - 28);
            y = 24;
          } else if (pageNumPos === 'top-right') {
            x = Math.max(20, width - tw - 28);
            y = Math.max(24, height - 30);
          }
          page.drawText(label, { x, y, size: pageNumSize, font, color: rgb(0.2, 0.25, 0.33) });
          setProgress(20 + Math.round(((i + 1) / total) * 70));
        });
        const out = await src.save();
        setResultBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }));
        setResultName(`${baseName}-numbered.pdf`);
      } else if (slug === 'delete-pdf-pages') {
        const buf = await first.arrayBuffer();
        const src = await PDFDocument.load(buf);
        const total = src.getPageCount();
        const toDelete = new Set(parsePageRangeClient(deletePagesInput, total));
        if (toDelete.size === 0) throw new Error(`Enter valid page numbers to delete (1–${total}).`);
        const keepIndices = Array.from({ length: total }, (_, i) => i).filter((idx) => !toDelete.has(idx));
        if (keepIndices.length === 0) throw new Error('Cannot delete every page. Keep at least 1 page.');
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, keepIndices);
        copied.forEach((p) => outDoc.addPage(p));
        const out = await outDoc.save();
        setResultBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }));
        setResultName(`${baseName}-trimmed.pdf`);
      } else if (slug === 'reorder-pdf-pages') {
        const buf = await first.arrayBuffer();
        const src = await PDFDocument.load(buf);
        const total = src.getPageCount();
        const tokens = reorderInput.split(/[\s,;]+/).map((t) => t.trim()).filter(Boolean);
        if (tokens.length === 0) throw new Error(`Enter page order numbers between 1 and ${total}, e.g. 3, 1, 2.`);
        const indices: number[] = [];
        for (const tok of tokens) {
          const n = Number(tok);
          if (!Number.isInteger(n) || n < 1 || n > total) {
            throw new Error(`Invalid page number "${tok}". Valid range is 1 to ${total}.`);
          }
          indices.push(n - 1);
        }
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, indices);
        copied.forEach((p) => outDoc.addPage(p));
        const out = await outDoc.save();
        setResultBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }));
        setResultName(`${baseName}-reordered.pdf`);
      }

      setProgress(100);
      setStatusText('Complete');
      onRun?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept={acceptForSlug}
        multiple={slug === 'merge-pdf' || slug === 'jpg-to-pdf'}
        reorderable={slug === 'merge-pdf' || slug === 'jpg-to-pdf'}
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          setResultBlob(null);
          setError(null);
          setProgress(0);
        }}
        label={
          slug === 'merge-pdf'
            ? 'Drop 2 or more PDF files to merge (reorder using arrows)'
            : slug === 'jpg-to-pdf'
            ? 'Drop one or more JPG/PNG/WebP images'
            : slug === 'word-to-pdf'
            ? 'Drop a .docx Word file here'
            : slug === 'pdf-ocr'
            ? 'Drop a scanned PDF or image file'
            : 'Drop a PDF file here or click to browse'
        }
      />

      {files.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-5 space-y-4">
          {pageCount !== null && (
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
              Detected {pageCount} page{pageCount === 1 ? '' : 's'} · Original size {formatBytes(files[0].size)}
            </p>
          )}

          {slug === 'split-pdf' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setSplitMode('range')} className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${splitMode === 'range' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
                  Extract page range
                </button>
                <button type="button" onClick={() => setSplitMode('all')} className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${splitMode === 'all' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
                  Split every page to ZIP
                </button>
              </div>
              {splitMode === 'range' && (
                <label className="block space-y-1 text-sm max-w-xs">
                  <span className="font-medium">Pages (e.g. 1-3, 5)</span>
                  <input type="text" value={pageRange} onChange={(e) => setPageRange(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
                </label>
              )}
            </div>
          )}

          {slug === 'rotate-pdf' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1 text-sm">
                <span className="font-medium block">Rotation angle</span>
                <select value={rotateAngle} onChange={(e) => setRotateAngle(Number(e.target.value) as 90 | 180 | 270)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value={90}>90° Clockwise</option>
                  <option value={180}>180° Upside down</option>
                  <option value={270}>270° Counter-clockwise</option>
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium block">Pages (blank = all)</span>
                <input type="text" value={pageRange} onChange={(e) => setPageRange(e.target.value)} placeholder="e.g. 1, 3-4" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
              </label>
            </div>
          )}

          {slug === 'compress-pdf' && (
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'light', label: 'Light (highest clarity)' },
                { id: 'balanced', label: 'Balanced (recommended)' },
                { id: 'max', label: 'Maximum compression' },
              ] as const).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCompressProfile(p.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${compressProfile === p.id ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {slug === 'add-pdf-watermark' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="space-y-1 text-sm lg:col-span-2">
                <span className="font-medium">Watermark text</span>
                <input type="text" value={wmText} onChange={(e) => setWmText(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium">Font size ({wmSize}pt)</span>
                <input type="range" min="16" max="96" value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium">Opacity ({Math.round(wmOpacity * 100)}%)</span>
                <input type="range" min="0.08" max="0.9" step="0.02" value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="w-full accent-violet-600" />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium">Angle ({wmAngle}°)</span>
                <input type="range" min="-60" max="60" value={wmAngle} onChange={(e) => setWmAngle(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium block">Color</span>
                <input type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} className="h-9 w-16 rounded border border-slate-300 cursor-pointer" />
              </label>
            </div>
          )}

          {slug === 'pdf-to-jpg' && (
            <label className="block space-y-1 text-sm max-w-xs">
              <span className="font-medium">Render resolution scale ({jpgScale.toFixed(1)}×)</span>
              <input type="range" min="1" max="3" step="0.2" value={jpgScale} onChange={(e) => setJpgScale(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
          )}

          {(slug === 'jpg-to-pdf' || slug === 'word-to-pdf') && (
            <label className="block space-y-1 text-sm max-w-xs">
              <span className="font-medium block">Page size</span>
              <select value={pageSize} onChange={(e) => setPageSize(e.target.value as 'A4' | 'LETTER')} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option value="A4">A4</option>
                <option value="LETTER">US Letter</option>
              </select>
            </label>
          )}

          {slug === 'pdf-ocr' && (
            <label className="block space-y-1 text-sm max-w-xs">
              <span className="font-medium block">Max PDF pages to scan</span>
              <input type="number" min="1" max="10" value={ocrMaxPages} onChange={(e) => setOcrMaxPages(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
            </label>
          )}

          {slug === 'unlock-pdf' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Authorized unlock only: enter the valid password for a PDF you own or have legal permission to decrypt.</span>
              </div>
              <label className="block space-y-1 text-sm max-w-sm">
                <span className="font-medium">Document password</span>
                <input type="password" value={unlockPassword} onChange={(e) => setUnlockPassword(e.target.value)} placeholder="Enter existing PDF password" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={authorizedConfirm} onChange={(e) => setAuthorizedConfirm(e.target.checked)} className="rounded" />
                I confirm I am authorized to remove the password from this document.
              </label>
            </div>
          )}

          {slug === 'add-page-numbers-pdf' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="space-y-1 text-sm">
                <span className="font-medium block">Position</span>
                <select value={pageNumPos} onChange={(e) => setPageNumPos(e.target.value as typeof pageNumPos)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="bottom-center">Bottom center</option>
                  <option value="bottom-right">Bottom right</option>
                  <option value="top-right">Top right</option>
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium block">Format</span>
                <select value={pageNumFormat} onChange={(e) => setPageNumFormat(e.target.value as typeof pageNumFormat)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="page-of">Page X of Y</option>
                  <option value="number-only">Number only (X)</option>
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium block">Font size ({pageNumSize}pt)</span>
                <input type="range" min="8" max="24" value={pageNumSize} onChange={(e) => setPageNumSize(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium block">Starting number</span>
                <input type="number" min="1" value={pageNumStart} onChange={(e) => setPageNumStart(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
              </label>
            </div>
          )}

          {slug === 'delete-pdf-pages' && (
            <label className="block space-y-1 text-sm max-w-sm">
              <span className="font-medium">Pages to delete (e.g. 2, 4-5)</span>
              <input type="text" value={deletePagesInput} onChange={(e) => setDeletePagesInput(e.target.value)} placeholder="e.g. 1, 3-4" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
            </label>
          )}

          {slug === 'reorder-pdf-pages' && (
            <label className="block space-y-1 text-sm max-w-md">
              <span className="font-medium">New page sequence (comma-separated, duplicates allowed)</span>
              <input type="text" value={reorderInput} onChange={(e) => setReorderInput(e.target.value)} placeholder="e.g. 3, 1, 2" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
            </label>
          )}

          <button
            type="button"
            onClick={process}
            disabled={processing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium transition-colors"
          >
            {processing && <Loader2 className="w-4 h-4 animate-spin" />}
            {processing ? statusText || 'Processing...' : 'Process File'}
          </button>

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
                  Output size: {formatBytes(resultBlob.size)}
                  {slug === 'compress-pdf' && files[0] && (
                    <span className="ml-2 font-medium text-emerald-700 dark:text-emerald-400">
                      ({Math.round(((files[0].size - resultBlob.size) / files[0].size) * 100)}% delta from {formatBytes(files[0].size)})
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
          {slug === 'compress-pdf' && compressNotice && (
            <div role="status" className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/80 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
              {compressNotice}
            </div>
          )}

          {extractedText && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Extracted text preview</span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void copyToClipboard(extractedText)} className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                  <button type="button" onClick={() => downloadText(extractedText, `${baseNameWithoutExt(resultName)}.txt`)} className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                    Save .txt
                  </button>
                </div>
              </div>
              <textarea readOnly rows={8} value={extractedText} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs font-mono" />
            </div>
          )}

          {jpgPreviews.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {jpgPreviews.map((p) => (
                <div key={p.name} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
                  <img src={p.url} alt={p.name} className="w-full aspect-[3/4] object-cover" />
                  <button
                    type="button"
                    onClick={() => downloadBlob(p.blob, p.name)}
                    className="w-full py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                  >
                    Save JPG
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
