import React, { useState } from 'react';
import JSZip from 'jszip';
import { Download, Loader2, FolderArchive, CheckCircle2 } from 'lucide-react';
import { DropZone } from '../components/DropZone';
import { downloadBlob, formatBytes } from '../lib/format';

interface ZipEntryInfo {
  name: string;
  size: number;
  dir: boolean;
  entry: JSZip.JSZipObject;
}

export const ZipToolsEngine: React.FC<{ slug: string; onRun?: () => void }> = ({ slug, onRun }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [archiveName, setArchiveName] = useState('nirmaan-archive');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<ZipEntryInfo[]>([]);
  const [doneSize, setDoneSize] = useState<number | null>(null);

  const createZip = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const zip = new JSZip();
      for (const f of files) {
        zip.file(f.name, f);
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
      setDoneSize(blob.size);
      downloadBlob(blob, `${archiveName.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'nirmaan-archive'}.zip`);
      onRun?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create ZIP archive.');
    } finally {
      setBusy(false);
    }
  };

  const inspectZip = async (next: File[]) => {
    setFiles(next);
    setEntries([]);
    setError(null);
    if (!next[0]) return;
    setBusy(true);
    try {
      const zip = await JSZip.loadAsync(next[0]);
      const list: ZipEntryInfo[] = [];
      zip.forEach((relPath, obj) => {
        if (relPath.includes('__MACOSX')) return;
        list.push({
          name: relPath,
          dir: obj.dir,
          size: (obj as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize || 0,
          entry: obj,
        });
      });
      setEntries(list);
      onRun?.();
    } catch {
      setError('Could not read archive. Make sure it is a valid, unencrypted .zip file.');
    } finally {
      setBusy(false);
    }
  };

  const extractOne = async (item: ZipEntryInfo) => {
    const blob = await item.entry.async('blob');
    const cleanName = item.name.split('/').pop() || 'extracted-file';
    downloadBlob(blob, cleanName);
  };

  if (slug === 'zip-creator') {
    const totalOrig = files.reduce((s, f) => s + f.size, 0);
    return (
      <div className="space-y-4">
        <DropZone multiple files={files} onFilesChange={(n) => { setFiles(n); setDoneSize(null); }} label="Drop files here to compress into a .zip archive" />
        <label className="block space-y-1 text-sm max-w-xs">
          <span className="font-medium">Archive filename</span>
          <div className="flex items-center gap-1.5">
            <input value={archiveName} onChange={(e) => setArchiveName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm" />
            <span className="text-slate-500 text-sm">.zip</span>
          </div>
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {doneSize !== null && (
          <div className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 tabular-nums">
            <CheckCircle2 className="w-4 h-4" /> Created ZIP: {formatBytes(doneSize)} (from {formatBytes(totalOrig)})
          </div>
        )}
        <button type="button" onClick={createZip} disabled={busy || files.length === 0} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderArchive className="w-4 h-4" />} Create & Download ZIP
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <DropZone accept=".zip,application/zip" files={files} onFilesChange={(n) => void inspectZip(n)} label="Drop a .zip archive to browse and extract files locally" />
      {busy && <div className="text-sm text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Reading archive...</div>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {entries.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
            Archive contents ({entries.filter((e) => !e.dir).length} files)
          </div>
          <ul className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[360px] overflow-y-auto">
            {entries.filter((e) => !e.dir).map((item) => (
              <li key={item.name} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-mono text-xs truncate text-slate-900 dark:text-slate-100">{item.name}</div>
                  {item.size > 0 && <div className="text-[11px] text-slate-500 tabular-nums">{formatBytes(item.size)}</div>}
                </div>
                <button type="button" onClick={() => void extractOne(item)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:border-blue-500 shrink-0">
                  <Download className="w-3.5 h-3.5" /> Extract
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
