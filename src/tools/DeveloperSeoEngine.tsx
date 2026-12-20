import React, { useMemo, useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import { copyToClipboard, downloadText, formatBytes } from '../lib/format';

function encodeBase64Utf8(str: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  let b64 = btoa(bin);
  if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64;
}

function decodeBase64Utf8(str: string): string {
  let clean = str.trim().replace(/-/g, '+').replace(/_/g, '/');
  while (clean.length % 4) clean += '=';
  const bin = atob(clean);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function explainCron(expr: string): string {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return 'Enter a standard 5-field cron expression: minute hour day-of-month month day-of-week.';
  const [min, hr, dom, mon, dow] = parts;
  const bits: string[] = [];
  if (min === '*' && hr === '*') bits.push('Every minute');
  else if (min.startsWith('*/')) bits.push(`Every ${min.slice(2)} minutes`);
  else if (hr.startsWith('*/')) bits.push(`At minute ${min}, every ${hr.slice(2)} hours`);
  else if (hr === '*') bits.push(`At minute ${min} past every hour`);
  else bits.push(`At ${hr.padStart(2, '0')}:${min.padStart(2, '0')}`);
  if (dom !== '*') bits.push(`on day ${dom} of the month`);
  if (mon !== '*') bits.push(`in month ${mon}`);
  if (dow !== '*') bits.push(`on weekday ${dow} (0=Sun)`);
  return bits.join(' ');
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function unescapeHtml(s: string): string {
  const doc = new DOMParser().parseFromString(s, 'text/html');
  return doc.documentElement.textContent || '';
}

function renderSafeMdBlocks(md: string) {
  return md.split(/\n\n+/).map((block, i) => {
    const t = block.trim();
    if (!t) return null;
    if (t.startsWith('### ')) return <h3 key={i} className="text-base font-bold mt-4 mb-1">{t.slice(4)}</h3>;
    if (t.startsWith('## ')) return <h2 key={i} className="text-xl font-bold mt-5 mb-2">{t.slice(3)}</h2>;
    if (t.startsWith('# ')) return <h1 key={i} className="text-2xl font-extrabold mt-2 mb-3">{t.slice(2)}</h1>;
    if (t.startsWith('- ')) {
      return (
        <ul key={i} className="list-disc pl-6 space-y-1 my-2">
          {t.split('\n').map((l, j) => <li key={j}>{l.replace(/^-\s+/, '')}</li>)}
        </ul>
      );
    }
    if (t.startsWith('```')) {
      return <pre key={i} className="rounded-lg bg-slate-900 text-slate-100 p-3 text-xs font-mono overflow-x-auto my-2">{t.replace(/^```[^\n]*\n?/, '').replace(/```$/, '')}</pre>;
    }
    return <p key={i} className="my-2 leading-relaxed">{t}</p>;
  });
}

export const DeveloperSeoEngine: React.FC<{ slug: string; onRun?: () => void }> = ({ slug, onRun }) => {
  const [input, setInput] = useState(
    slug === 'json-formatter'
      ? '{"name":"Nirmaan Tools","free":true,"categories":8,"tools":100}'
      : slug === 'jwt-decoder'
      ? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkRlbW8gVXNlciIsImlhdCI6MTUxNjIzOTAyMn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
      : slug === 'regex-tester'
      ? 'Contact support@nirmaantools.app or hello@example.com for help.'
      : slug === 'markdown-preview'
      ? '# Hello Nirmaan Tools\n\nWrite **Markdown** on the left and preview cleanly on the right.\n\n- Fast local parsing\n- Zero HTML injection\n- Works offline'
      : slug === 'xml-sitemap-generator'
      ? 'https://example.com/\nhttps://example.com/tools\nhttps://example.com/about'
      : slug === 'cron-expression-explainer'
      ? '0 9 * * 1-5'
      : ''
  );
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Regex
  const [pattern, setPattern] = useState('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}');
  const [flags, setFlags] = useState('g');

  // Base64
  const [urlSafe, setUrlSafe] = useState(false);

  // SEO Meta Generator
  const [seoTitle, setSeoTitle] = useState('Nirmaan Tools – 100 Free Online Tools');
  const [seoDesc, setSeoDesc] = useState('Fast, private online tools for PDFs, images, QR codes, calculators, converters, and SEO.');
  const [seoUrl, setSeoUrl] = useState('https://nirmaantools.app/');
  const [seoSite, setSeoSite] = useState('Nirmaan Tools');

  // Robots
  const [robotDisallow, setRobotDisallow] = useState('/admin/\n/private/');
  const [robotSitemap, setRobotSitemap] = useState('https://example.com/sitemap.xml');

  // Schema
  const [schemaType, setSchemaType] = useState<'WebSite' | 'Article' | 'Organization' | 'FAQPage'>('WebSite');
  const [schemaName, setSchemaName] = useState('Nirmaan Tools');
  const [schemaDesc, setSchemaDesc] = useState('100 free online tools for everyday work.');

  const doCopy = async (val: string) => {
    if (await copyToClipboard(val)) {
      setCopied(true);
      onRun?.();
      setTimeout(() => setCopied(false), 1500);
    }
  };

  if (slug === 'json-formatter') {
    const run = (indent: number) => {
      setError(null);
      try {
        const parsed = JSON.parse(input);
        setOutput(JSON.stringify(parsed, null, indent));
        onRun?.();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Invalid JSON');
      }
    };
    return (
      <div className="space-y-4">
        <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste JSON here..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-xs font-mono" />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => run(2)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">Format (2 spaces)</button>
          <button type="button" onClick={() => run(4)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">Format (4 spaces)</button>
          <button type="button" onClick={() => run(0)} className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium">Minify</button>
        </div>
        {error && <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs font-mono text-red-700 dark:text-red-300">{error}</div>}
        {output && (
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs text-slate-500">
              <span className="tabular-nums">Valid JSON · {formatBytes(new TextEncoder().encode(output).length)}</span>
              <button type="button" onClick={() => void doCopy(output)} className="text-blue-600 dark:text-blue-400 font-medium">{copied ? 'Copied' : 'Copy'}</button>
            </div>
            <textarea readOnly rows={10} value={output} className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs font-mono" />
          </div>
        )}
      </div>
    );
  }

  if (slug === 'base64-encoder-decoder') {
    const encode = () => {
      setError(null);
      try { setOutput(encodeBase64Utf8(input, urlSafe)); onRun?.(); }
      catch (e) { setError(e instanceof Error ? e.message : 'Encode failed'); }
    };
    const decode = () => {
      setError(null);
      try { setOutput(decodeBase64Utf8(input)); onRun?.(); }
      catch { setError('Invalid Base64 input string.'); }
    };
    return (
      <div className="space-y-4">
        <textarea rows={6} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Enter text or Base64 string..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-xs font-mono" />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={encode} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">Encode Base64</button>
          <button type="button" onClick={decode} className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium">Decode Base64</button>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} /> URL-safe</label>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        {output && (
          <div className="space-y-2">
            <textarea readOnly rows={6} value={output} className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs font-mono" />
            <button type="button" onClick={() => void doCopy(output)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} Copy</button>
          </div>
        )}
      </div>
    );
  }

  if (slug === 'jwt-decoder') {
    const decoded = useMemo(() => {
      try {
        const parts = input.trim().split('.');
        if (parts.length < 2) return null;
        return {
          header: JSON.stringify(JSON.parse(decodeBase64Utf8(parts[0])), null, 2),
          payloadObj: JSON.parse(decodeBase64Utf8(parts[1])) as Record<string, unknown>,
          payload: JSON.stringify(JSON.parse(decodeBase64Utf8(parts[1])), null, 2),
        };
      } catch {
        return null;
      }
    }, [input]);
    const expRaw = decoded?.payloadObj?.exp;
    const expMs = typeof expRaw === 'number' && Number.isFinite(expRaw) ? expRaw * 1000 : null;
    const expFormatted = (() => {
      if (expMs === null) return null;
      const d = new Date(expMs);
      return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 19) + 'Z';
    })();
    return (
      <div className="space-y-4">
        <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2">
          Local inspection only — tokens never leave your browser and signatures are not cryptographically verified here.
        </p>
        <textarea rows={4} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste JWT token (header.payload.signature)..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs font-mono break-all" />
        {decoded ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-blue-600">Header</span>
              <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs font-mono overflow-x-auto">{decoded.header}</pre>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs"><span className="font-semibold text-violet-600">Payload</span>{expFormatted && <span className="text-slate-500">exp: {expFormatted}</span>}</div>
              <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs font-mono overflow-x-auto">{decoded.payload}</pre>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Paste a valid 3-part Base64URL JWT to inspect.</p>
        )}
      </div>
    );
  }

  if (slug === 'html-encoder-decoder') {
    return (
      <div className="space-y-4">
        <textarea rows={6} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste HTML or encoded entities..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-xs font-mono" />
        <div className="flex gap-2">
          <button type="button" onClick={() => { setOutput(escapeHtml(input)); onRun?.(); }} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">Encode Entities</button>
          <button type="button" onClick={() => { setOutput(unescapeHtml(input)); onRun?.(); }} className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium">Decode Entities</button>
        </div>
        {output && (
          <div className="space-y-2">
            <textarea readOnly rows={6} value={output} className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs font-mono" />
            <button type="button" onClick={() => void doCopy(output)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">{copied ? 'Copied' : 'Copy'}</button>
          </div>
        )}
      </div>
    );
  }

  if (slug === 'regex-tester') {
    const matchInfo = useMemo(() => {
      try {
        const re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
        const matches = Array.from(input.matchAll(re)).map((m) => m[0]);
        return { error: null as string | null, matches };
      } catch (e) {
        return { error: e instanceof Error ? e.message : 'Invalid regex', matches: [] };
      }
    }, [pattern, flags, input]);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-3">
          <label className="space-y-1 text-sm"><span className="font-medium">Pattern</span><input value={pattern} onChange={(e) => setPattern(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs" /></label>
          <label className="space-y-1 text-sm"><span className="font-medium">Flags</span><input value={flags} onChange={(e) => setFlags(e.target.value.replace(/[^gimsuy]/g, ''))} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs" /></label>
        </div>
        <textarea rows={6} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Sample text to test..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm font-mono" />
        {matchInfo.error ? (
          <p className="text-xs text-red-600 font-mono">{matchInfo.error}</p>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2">
            <div className="text-xs font-semibold tabular-nums">{matchInfo.matches.length} match{matchInfo.matches.length === 1 ? '' : 'es'} found</div>
            <div className="flex flex-wrap gap-2">
              {matchInfo.matches.map((m, i) => (
                <span key={i} className="px-2.5 py-1 rounded bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-200 font-mono text-xs">{m}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (slug === 'css-minifier' || slug === 'js-minifier') {
    const minify = () => {
      const cleaned = slug === 'css-minifier'
        ? input.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{:;,}])\s*/g, '$1').replace(/;}/g, '}').trim()
        : input
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/(^|[\t ])\/\/[^\n]*/gm, '$1')
            .replace(/\s+/g, ' ')
            .replace(/\s*([{}();,])\s*/g, '$1')
            .trim();
      setOutput(cleaned);
      onRun?.();
    };
    const origB = new TextEncoder().encode(input).length;
    const outB = new TextEncoder().encode(output).length;
    return (
      <div className="space-y-4">
        <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Paste ${slug === 'css-minifier' ? 'CSS' : 'JavaScript'} snippet...`} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-xs font-mono" />
        <button type="button" onClick={minify} className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium">Minify Code</button>
        {output && (
          <div className="space-y-2">
            <div className="text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatBytes(origB)} → {formatBytes(outB)} ({origB > 0 ? Math.round(((origB - outB) / origB) * 100) : 0}% smaller)
            </div>
            <textarea readOnly rows={6} value={output} className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs font-mono" />
            <button type="button" onClick={() => void doCopy(output)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">{copied ? 'Copied' : 'Copy Minified'}</button>
          </div>
        )}
      </div>
    );
  }

  if (slug === 'markdown-preview') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={12} value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-xs font-mono" />
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-5 text-sm overflow-y-auto max-h-[340px]">
          {renderSafeMdBlocks(input)}
        </div>
      </div>
    );
  }

  if (slug === 'meta-tag-generator') {
    const snippet = `<title>${escapeHtml(seoTitle)}</title>\n<meta name="description" content="${escapeHtml(seoDesc)}" />\n<link rel="canonical" href="${escapeHtml(seoUrl)}" />\n<meta property="og:type" content="website" />\n<meta property="og:site_name" content="${escapeHtml(seoSite)}" />\n<meta property="og:title" content="${escapeHtml(seoTitle)}" />\n<meta property="og:description" content="${escapeHtml(seoDesc)}" />\n<meta property="og:url" content="${escapeHtml(seoUrl)}" />\n<meta name="twitter:card" content="summary_large_image" />\n<meta name="twitter:title" content="${escapeHtml(seoTitle)}" />\n<meta name="twitter:description" content="${escapeHtml(seoDesc)}" />`;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <label className="space-y-1"><span className="font-medium">Title ({seoTitle.length}/60)</span><input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" /></label>
          <label className="space-y-1"><span className="font-medium">Site Name</span><input value={seoSite} onChange={(e) => setSeoSite(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" /></label>
          <label className="space-y-1 sm:col-span-2"><span className="font-medium">Canonical URL</span><input value={seoUrl} onChange={(e) => setSeoUrl(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs" /></label>
          <label className="space-y-1 sm:col-span-2"><span className="font-medium">Meta Description ({seoDesc.length}/160)</span><textarea rows={2} value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" /></label>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
          <div className="text-xs text-slate-500">Search result preview</div>
          <div className="text-blue-700 dark:text-blue-400 text-lg font-medium truncate">{seoTitle}</div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 truncate">{seoUrl}</div>
          <div className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{seoDesc}</div>
        </div>
        <textarea readOnly rows={8} value={snippet} className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-xs" />
        <button type="button" onClick={() => void doCopy(snippet)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">{copied ? 'Copied HTML' : 'Copy Meta Tags'}</button>
      </div>
    );
  }

  if (slug === 'robots-txt-generator') {
    const robots = `User-agent: *\nAllow: /\n${robotDisallow.split('\n').map((l) => l.trim()).filter(Boolean).map((p) => `Disallow: ${p}`).join('\n')}\n\nSitemap: ${robotSitemap.trim()}`;
    return (
      <div className="space-y-4">
        <label className="block space-y-1 text-sm"><span className="font-medium">Disallow paths (one per line)</span><textarea rows={4} value={robotDisallow} onChange={(e) => setRobotDisallow(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs" /></label>
        <label className="block space-y-1 text-sm"><span className="font-medium">Sitemap URL</span><input value={robotSitemap} onChange={(e) => setRobotSitemap(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs" /></label>
        <textarea readOnly rows={6} value={robots} className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-xs" />
        <div className="flex gap-2">
          <button type="button" onClick={() => void doCopy(robots)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">{copied ? 'Copied' : 'Copy'}</button>
          <button type="button" onClick={() => downloadText(robots, 'robots.txt')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium"><Download className="w-4 h-4" /> robots.txt</button>
        </div>
      </div>
    );
  }

  if (slug === 'xml-sitemap-generator') {
    const today = new Date().toISOString().slice(0, 10);
    const urls = input.split('\n').map((u) => u.trim()).filter((u) => /^https?:\/\/\S+$/i.test(u));
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${escapeHtml(u)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`).join('\n')}\n</urlset>`;
    return (
      <div className="space-y-4">
        <textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} placeholder="One full URL per line (https://...)" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs" />
        <textarea readOnly rows={7} value={xml} className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-xs" />
        <div className="flex gap-2">
          <button type="button" onClick={() => void doCopy(xml)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">{copied ? 'Copied' : 'Copy XML'}</button>
          <button type="button" onClick={() => downloadText(xml, 'sitemap.xml', 'application/xml')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium"><Download className="w-4 h-4" /> sitemap.xml</button>
        </div>
      </div>
    );
  }

  if (slug === 'schema-jsonld-generator') {
    const obj =
      schemaType === 'FAQPage'
        ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: `What is ${schemaName}?`, acceptedAnswer: { '@type': 'Answer', text: schemaDesc } }] }
        : { '@context': 'https://schema.org', '@type': schemaType, name: schemaName, description: schemaDesc, url: seoUrl };
    const safeJson = JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
    const code = `<script type="application/ld+json">\n${safeJson}\n</script>`;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <select value={schemaType} onChange={(e) => setSchemaType(e.target.value as typeof schemaType)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
            <option value="WebSite">WebSite</option>
            <option value="Organization">Organization</option>
            <option value="Article">Article</option>
            <option value="FAQPage">FAQPage</option>
          </select>
          <input value={schemaName} onChange={(e) => setSchemaName(e.target.value)} placeholder="Name / Headline" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" />
          <input value={seoUrl} onChange={(e) => setSeoUrl(e.target.value)} placeholder="URL" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 sm:col-span-2 font-mono text-xs" />
          <textarea rows={2} value={schemaDesc} onChange={(e) => setSchemaDesc(e.target.value)} placeholder="Description" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 sm:col-span-2" />
        </div>
        <textarea readOnly rows={9} value={code} className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-xs" />
        <button type="button" onClick={() => void doCopy(code)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">{copied ? 'Copied' : 'Copy JSON-LD'}</button>
      </div>
    );
  }

  // Cron expression explainer
  return (
    <div className="space-y-4">
      <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="0 9 * * 1-5" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-lg font-mono text-center" />
      <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-5 text-center">
        <div className="text-xs text-blue-600 dark:text-blue-400 font-semibold mb-1">Human-Readable Schedule</div>
        <div className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">{explainCron(input)}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        {['*/5 * * * *', '0 * * * *', '0 9 * * 1-5', '0 0 * * 0', '30 2 1 * *'].map((preset) => (
          <button key={preset} type="button" onClick={() => setInput(preset)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-mono text-xs hover:border-blue-500">{preset}</button>
        ))}
      </div>
    </div>
  );
};
