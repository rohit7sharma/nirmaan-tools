import React, { useEffect, useMemo, useState } from 'react';
import { diffLines, diffWords } from 'diff';
import { Copy, Check, Download, Play, Pause, Square, RotateCcw } from 'lucide-react';
import { copyToClipboard, downloadText } from '../lib/format';

function toTitleCase(str: string): string {
  return str.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function toSentenceCase(str: string): string {
  return str
    .toLowerCase()
    .replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
}

function splitWords(str: string): string[] {
  return str
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_\-\s]+/g, ' ')
    .trim()
    .toLowerCase()
    .split(' ')
    .filter(Boolean);
}

export const TextToolsEngine: React.FC<{ slug: string; onRun?: () => void }> = ({ slug, onRun }) => {
  const [text, setText] = useState(
    slug === 'remove-duplicate-lines'
      ? 'apple@example.com\nbanana@example.com\nApple@example.com\norange@example.com\n  banana@example.com  \n\npear@example.com'
      : slug === 'url-encoder-decoder'
      ? 'https://nirmaantools.app/search?q=compress pdf online&sort=popular&lang=en-US'
      : ''
  );
  const [findQuery, setFindQuery] = useState('');
  const [replaceVal, setReplaceVal] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [slugSep, setSlugSep] = useState<'-' | '_'>('-');
  const [compareRight, setCompareRight] = useState('');
  const [diffMode, setDiffMode] = useState<'words' | 'lines'>('words');
  const [copied, setCopied] = useState(false);

  // Dedupe options
  const [dedupeTrim, setDedupeTrim] = useState(true);
  const [dedupeIgnoreCase, setDedupeIgnoreCase] = useState(true);
  const [dedupeDropEmpty, setDedupeDropEmpty] = useState(true);
  const [dedupeSort, setDedupeSort] = useState<'keep' | 'asc' | 'desc'>('keep');
  const [dedupeStats, setDedupeStats] = useState<{ before: number; after: number } | null>(null);

  // TTS state
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState('');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slug !== 'text-to-speech' || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0 && !voiceName) {
        const preferred = list.find((v) => v.default) || list[0];
        setVoiceName(preferred.name);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [slug, voiceName]);

  const handleCopy = async (val: string) => {
    if (await copyToClipboard(val)) {
      setCopied(true);
      onRun?.();
      setTimeout(() => setCopied(false), 1500);
    }
  };

  // Word & Character stats
  const metrics = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;
    const lines = text ? text.split('\n').length : 0;
    const bytes = new TextEncoder().encode(text).length;
    const readMin = Math.ceil(words.length / 225);
    const speakMin = Math.ceil(words.length / 150);

    const freq = new Map<string, number>();
    const stopWords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'have', 'has', 'not', 'but', 'you', 'your', 'into', 'will']);
    for (const w of words) {
      const clean = w.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (clean.length < 3 || stopWords.has(clean)) continue;
      freq.set(clean, (freq.get(clean) || 0) + 1);
    }
    const topKeywords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return { words: words.length, chars, charsNoSpaces, sentences, paragraphs, lines, bytes, readMin, speakMin, topKeywords };
  }, [text]);

  if (slug === 'word-counter' || slug === 'character-counter') {
    const limits = [
      { label: 'SEO Meta Title', max: 60 },
      { label: 'SEO Meta Description', max: 160 },
      { label: 'X / Twitter Post', max: 280 },
      { label: 'LinkedIn Summary', max: 2600 },
    ];
    return (
      <div className="space-y-5">
        <textarea
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or start typing your text here..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Words', val: metrics.words },
            { label: 'Characters', val: metrics.chars },
            { label: 'Without spaces', val: metrics.charsNoSpaces },
            { label: slug === 'character-counter' ? 'UTF-8 Bytes' : 'Sentences', val: slug === 'character-counter' ? metrics.bytes : metrics.sentences },
            { label: 'Paragraphs', val: metrics.paragraphs },
            { label: 'Lines', val: metrics.lines },
            { label: 'Reading time', val: `${metrics.readMin} min` },
            { label: 'Speaking time', val: `${metrics.speakMin} min` },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">{stat.val}</div>
            </div>
          ))}
        </div>

        {slug === 'character-counter' ? (
          <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Platform length limits</h3>
            <div className="space-y-3">
              {limits.map((lim) => {
                const pct = Math.min((metrics.chars / lim.max) * 100, 100);
                const over = metrics.chars > lim.max;
                return (
                  <div key={lim.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-700 dark:text-slate-300 font-medium">{lim.label}</span>
                      <span className={`font-mono tabular-nums ${over ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>
                        {metrics.chars} / {lim.max}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all ${over ? 'bg-red-500' : 'bg-blue-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          metrics.topKeywords.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Top keywords</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {metrics.topKeywords.map(([word, count]) => (
                  <div key={word} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{word}</span>
                    <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400 ml-2">
                      {count}×
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => handleCopy(text)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy text'}
          </button>
          <button type="button" onClick={() => setText('')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
            <RotateCcw className="w-4 h-4" /> Clear
          </button>
        </div>
      </div>
    );
  }

  if (slug === 'case-converter') {
    const transform = (mode: string) => {
      let next = text;
      const words = splitWords(text);
      switch (mode) {
        case 'upper': next = text.toUpperCase(); break;
        case 'lower': next = text.toLowerCase(); break;
        case 'title': next = toTitleCase(text); break;
        case 'sentence': next = toSentenceCase(text); break;
        case 'camel': next = words.map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(''); break;
        case 'pascal': next = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(''); break;
        case 'snake': next = words.join('_'); break;
        case 'kebab': next = words.join('-'); break;
        case 'alt': next = [...text].map((ch, i) => (i % 2 === 0 ? ch.toLowerCase() : ch.toUpperCase())).join(''); break;
        case 'inverse': next = [...text].map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase())).join(''); break;
      }
      setText(next);
      onRun?.();
    };
    const buttons = [
      { id: 'upper', label: 'UPPERCASE' },
      { id: 'lower', label: 'lowercase' },
      { id: 'title', label: 'Title Case' },
      { id: 'sentence', label: 'Sentence case' },
      { id: 'camel', label: 'camelCase' },
      { id: 'pascal', label: 'PascalCase' },
      { id: 'snake', label: 'snake_case' },
      { id: 'kebab', label: 'kebab-case' },
      { id: 'alt', label: 'aLtErNaTiNg' },
      { id: 'inverse', label: 'iNVERSE cASE' },
    ];
    return (
      <div className="space-y-4">
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text to transform..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <div className="flex flex-wrap gap-2">
          {buttons.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => transform(b.id)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              {b.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <button type="button" onClick={() => handleCopy(text)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy result'}
          </button>
          <button type="button" onClick={() => downloadText(text, 'converted-case.txt')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <Download className="w-4 h-4" /> Download .txt
          </button>
        </div>
      </div>
    );
  }

  if (slug === 'remove-duplicate-lines') {
    const clean = () => {
      const raw = text.split('\n');
      const seen = new Set<string>();
      let out: string[] = [];
      for (const line of raw) {
        const processed = dedupeTrim ? line.trim() : line;
        if (dedupeDropEmpty && processed.length === 0) continue;
        const key = dedupeIgnoreCase ? processed.toLowerCase() : processed;
        if (!seen.has(key)) {
          seen.add(key);
          out.push(processed);
        }
      }
      if (dedupeSort === 'asc') out = out.sort((a, b) => a.localeCompare(b));
      if (dedupeSort === 'desc') out = out.sort((a, b) => b.localeCompare(a));
      setDedupeStats({ before: raw.length, after: out.length });
      setText(out.join('\n'));
      onRun?.();
    };
    return (
      <div className="space-y-4">
        <textarea
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste one item per line..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <div className="flex flex-wrap gap-4 items-center text-sm text-slate-700 dark:text-slate-300">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={dedupeTrim} onChange={(e) => setDedupeTrim(e.target.checked)} className="rounded" />
            Trim whitespace
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={dedupeIgnoreCase} onChange={(e) => setDedupeIgnoreCase(e.target.checked)} className="rounded" />
            Ignore case
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={dedupeDropEmpty} onChange={(e) => setDedupeDropEmpty(e.target.checked)} className="rounded" />
            Remove empty lines
          </label>
          <select
            value={dedupeSort}
            onChange={(e) => setDedupeSort(e.target.value as 'keep' | 'asc' | 'desc')}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
          >
            <option value="keep">Keep original order</option>
            <option value="asc">Sort A → Z</option>
            <option value="desc">Sort Z → A</option>
          </select>
        </div>
        {dedupeStats && (
          <div className="text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-lg px-3.5 py-2.5 tabular-nums">
            Removed {Math.max(0, dedupeStats.before - dedupeStats.after)} duplicate/empty lines · {dedupeStats.after} unique lines remaining
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={clean} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
            Remove duplicates
          </button>
          <button type="button" onClick={() => handleCopy(text)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy list'}
          </button>
          <button type="button" onClick={() => downloadText(text, 'unique-lines.txt')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <Download className="w-4 h-4" /> Download .txt
          </button>
        </div>
      </div>
    );
  }

  if (slug === 'text-to-speech') {
    const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    const play = () => {
      if (!supported || !text.trim()) return;
      if (paused) {
        window.speechSynthesis.resume();
        setPaused(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const selected = voices.find((v) => v.name === voiceName);
      if (selected) utter.voice = selected;
      utter.rate = rate;
      utter.pitch = pitch;
      utter.onend = () => { setSpeaking(false); setPaused(false); };
      utter.onerror = () => { setSpeaking(false); setPaused(false); };
      setSpeaking(true);
      setPaused(false);
      window.speechSynthesis.speak(utter);
      onRun?.();
    };
    const pause = () => {
      window.speechSynthesis.pause();
      setPaused(true);
    };
    const stop = () => {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      setPaused(false);
    };
    return (
      <div className="space-y-4">
        {!supported && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-3 text-sm text-amber-800 dark:text-amber-200">
            Your current browser does not expose the Web Speech Synthesis API. Try Chrome, Edge, or Safari.
          </div>
        )}
        <textarea
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste the text you would like read aloud..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700 dark:text-slate-300">Voice</span>
            <select
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="font-medium text-slate-700 dark:text-slate-300">Speed</span>
              <span className="font-mono tabular-nums text-xs text-slate-500">{rate.toFixed(1)}×</span>
            </div>
            <input type="range" min="0.5" max="2" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-blue-600" />
          </label>
          <label className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="font-medium text-slate-700 dark:text-slate-300">Pitch</span>
              <span className="font-mono tabular-nums text-xs text-slate-500">{pitch.toFixed(1)}</span>
            </div>
            <input type="range" min="0.5" max="1.8" step="0.1" value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="w-full accent-violet-600" />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={play} disabled={!text.trim()} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium">
            <Play className="w-4 h-4" /> {paused ? 'Resume' : 'Speak'}
          </button>
          <button type="button" onClick={pause} disabled={!speaking || paused} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium disabled:opacity-40">
            <Pause className="w-4 h-4" /> Pause
          </button>
          <button type="button" onClick={stop} disabled={!speaking} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium disabled:opacity-40">
            <Square className="w-4 h-4" /> Stop
          </button>
        </div>
      </div>
    );
  }

  if (slug === 'text-comparison') {
    const parts = diffMode === 'words' ? diffWords(text, compareRight) : diffLines(text, compareRight);
    const addedCount = parts.filter((p) => p.added).reduce((acc, p) => acc + (p.count || 0), 0);
    const removedCount = parts.filter((p) => p.removed).reduce((acc, p) => acc + (p.count || 0), 0);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setDiffMode('words')} className={`px-3 py-1.5 text-xs font-medium rounded-md ${diffMode === 'words' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}>
              Word diff
            </button>
            <button type="button" onClick={() => setDiffMode('lines')} className={`px-3 py-1.5 text-xs font-medium rounded-md ${diffMode === 'lines' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}>
              Line diff
            </button>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">+{addedCount} added</span>
            <span className="mx-2">·</span>
            <span className="text-red-700 dark:text-red-400 font-medium">−{removedCount} removed</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Original text</span>
            <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste original version..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600" />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Modified text</span>
            <textarea rows={7} value={compareRight} onChange={(e) => setCompareRight(e.target.value)} placeholder="Paste modified version..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600" />
          </label>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words min-h-[120px]">
          {parts.length === 0 || (!text && !compareRight) ? (
            <span className="text-slate-400 font-sans">Enter text in both boxes above to see highlighted differences.</span>
          ) : (
            parts.map((part, i) => (
              <span
                key={i}
                className={
                  part.added
                    ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 px-0.5 rounded'
                    : part.removed
                    ? 'bg-red-100 dark:bg-red-950/80 text-red-900 dark:text-red-200 line-through px-0.5 rounded'
                    : 'text-slate-800 dark:text-slate-200'
                }
              >
                {part.value}
              </span>
            ))
          )}
        </div>
      </div>
    );
  }

  if (slug === 'text-reverser') {
    const revChars = [...text].reverse().join('');
    const revWords = text.split(/(\s+)/).reverse().join('');
    const revLines = text.split('\n').reverse().join('\n');
    const normalized = text.toLowerCase().replace(/[^a-z0-9]/g, '');
    const isPalindrome = normalized.length >= 2 && normalized === [...normalized].reverse().join('');
    return (
      <div className="space-y-4">
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text to reverse..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
        {normalized.length >= 2 && (
          <p className={`text-xs font-medium ${isPalindrome ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {isPalindrome ? 'This text is a palindrome.' : 'Not a palindrome.'}
          </p>
        )}
        {[
          { label: 'Reversed Characters', value: revChars },
          { label: 'Reversed Word Order', value: revWords },
          { label: 'Reversed Line Order', value: revLines },
        ].map((item) => (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{item.label}</span>
              <button type="button" onClick={() => handleCopy(item.value)} className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">Copy</button>
            </div>
            <textarea readOnly rows={2} value={item.value} className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm font-mono" />
          </div>
        ))}
      </div>
    );
  }

  if (slug === 'find-and-replace') {
    let matchCount = 0;
    let preview = text;
    let replaceError: string | null = null;
    if (findQuery) {
      try {
        const flags = caseSensitive ? 'g' : 'gi';
        const rx = useRegex ? new RegExp(findQuery, flags) : new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
        const matches = text.match(rx);
        matchCount = matches ? matches.length : 0;
        preview = text.replace(rx, replaceVal);
      } catch (e) {
        replaceError = e instanceof Error ? e.message : 'Invalid regular expression.';
      }
    }
    return (
      <div className="space-y-4">
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste source text..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" value={findQuery} onChange={(e) => setFindQuery(e.target.value)} placeholder="Find..." className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
          <input type="text" value={replaceVal} onChange={(e) => setReplaceVal(e.target.value)} placeholder="Replace with..." className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
          <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} className="rounded" /> Case sensitive</label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} className="rounded" /> Regex mode</label>
          {findQuery && !replaceError && <span className="font-mono text-blue-600 dark:text-blue-400">{matchCount} match{matchCount === 1 ? '' : 'es'}</span>}
        </div>
        {replaceError && <p className="text-xs text-red-600 dark:text-red-400">{replaceError}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { setText(preview); onRun?.(); }} disabled={!findQuery || !!replaceError} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium">Apply Replace All</button>
          <button type="button" onClick={() => handleCopy(preview)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">{copied ? 'Copied' : 'Copy Preview'}</button>
        </div>
      </div>
    );
  }

  if (slug === 'sort-lines') {
    const applySort = (mode: 'asc' | 'desc' | 'num-asc' | 'num-desc' | 'len' | 'shuffle') => {
      const lines = text.split('\n');
      const next = [...lines];
      if (mode === 'asc') next.sort((a, b) => a.localeCompare(b));
      else if (mode === 'desc') next.sort((a, b) => b.localeCompare(a));
      else if (mode === 'num-asc') next.sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0));
      else if (mode === 'num-desc') next.sort((a, b) => (parseFloat(b) || 0) - (parseFloat(a) || 0));
      else if (mode === 'len') next.sort((a, b) => a.length - b.length);
      else if (mode === 'shuffle') {
        for (let i = next.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [next[i], next[j]] = [next[j], next[i]];
        }
      }
      setText(next.join('\n'));
      onRun?.();
    };
    return (
      <div className="space-y-4">
        <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste one item per line..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600" />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => applySort('asc')} className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium">A → Z</button>
          <button type="button" onClick={() => applySort('desc')} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">Z → A</button>
          <button type="button" onClick={() => applySort('num-asc')} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">Numeric ↑</button>
          <button type="button" onClick={() => applySort('num-desc')} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">Numeric ↓</button>
          <button type="button" onClick={() => applySort('len')} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">By Length</button>
          <button type="button" onClick={() => applySort('shuffle')} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">Shuffle</button>
          <button type="button" onClick={() => handleCopy(text)} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">{copied ? 'Copied' : 'Copy'}</button>
        </div>
      </div>
    );
  }

  if (slug === 'strip-html-tags') {
    const cleanText = (() => {
      if (!text.trim() || typeof DOMParser === 'undefined') return '';
      const doc = new DOMParser().parseFromString(text, 'text/html');
      doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());
      return (doc.body.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    })();
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste HTML markup here..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs font-mono" />
          <textarea readOnly rows={9} value={cleanText} placeholder="Clean plain text output..." className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => handleCopy(cleanText)} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">{copied ? 'Copied' : 'Copy Plain Text'}</button>
          <button type="button" onClick={() => downloadText(cleanText, 'stripped.txt')} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">Download .txt</button>
        </div>
      </div>
    );
  }

  if (slug === 'slug-generator') {
    const slugOut = text
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, slugSep)
      .replace(new RegExp(`^\\${slugSep}+|\\${slugSep}+$`, 'g'), '');
    return (
      <div className="space-y-4">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter article title, e.g. 10 Best Free PDF Tools in 2026!"
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <div className="flex gap-2">
          <button type="button" onClick={() => setSlugSep('-')} className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${slugSep === '-' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>Hyphen (-)</button>
          <button type="button" onClick={() => setSlugSep('_')} className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${slugSep === '_' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>Underscore (_)</button>
        </div>
        <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 flex items-center justify-between gap-3">
          <code className="text-sm font-mono font-semibold text-blue-900 dark:text-blue-200 break-all">{slugOut || 'your-url-slug-here'}</code>
          <button type="button" onClick={() => handleCopy(slugOut)} disabled={!slugOut} className="shrink-0 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium">
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    );
  }

  // URL encoder / decoder
  const parsedParams = useMemo(() => {
    try {
      const qIndex = text.indexOf('?');
      const raw = qIndex >= 0 ? text.slice(qIndex + 1) : text.includes('=') ? text : '';
      if (!raw) return [];
      const sp = new URLSearchParams(raw);
      return Array.from(sp.entries());
    } catch {
      return [];
    }
  }, [text]);

  const applyUrl = (fn: (s: string) => string) => {
    try {
      setText(fn(text));
      onRun?.();
    } catch {
      // Keep current text if malformed URI sequence
    }
  };

  return (
    <div className="space-y-4">
      <textarea
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste URL or query string to encode or decode..."
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm font-mono break-all focus:outline-none focus:ring-2 focus:ring-blue-600"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => applyUrl(encodeURIComponent)} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
          Encode Component
        </button>
        <button type="button" onClick={() => applyUrl(decodeURIComponent)} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium">
          Decode Component
        </button>
        <button type="button" onClick={() => applyUrl(encodeURI)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
          Encode Full URI
        </button>
        <button type="button" onClick={() => applyUrl(decodeURI)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
          Decode Full URI
        </button>
        <button type="button" onClick={() => handleCopy(text)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {parsedParams.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Parsed query parameters ({parsedParams.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {parsedParams.map(([k, v], i) => (
                  <tr key={`${k}-${i}`}>
                    <td className="px-4 py-2 font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">{k}</td>
                    <td className="px-4 py-2 font-mono text-xs text-slate-800 dark:text-slate-200 break-all">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
