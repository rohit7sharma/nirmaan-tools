import React, { useRef, useState } from 'react';
import { UploadCloud, X, ArrowUp, ArrowDown, File as FileIcon } from 'lucide-react';
import { formatBytes } from '../lib/format';

interface DropZoneProps {
  accept?: string;
  multiple?: boolean;
  maxSizeMb?: number;
  files: File[];
  onFilesChange: (files: File[]) => void;
  label?: string;
  hint?: string;
  reorderable?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({
  accept,
  multiple = false,
  maxSizeMb = 25,
  files,
  onFilesChange,
  label = 'Drop your file here or click to browse',
  hint,
  reorderable = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndAdd = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    setError(null);
    const accepted: File[] = [];
    const maxBytes = maxSizeMb * 1024 * 1024;
    for (const file of Array.from(incoming)) {
      if (file.size > maxBytes) {
        setError(`"${file.name}" exceeds the ${maxSizeMb} MB limit.`);
        continue;
      }
      if (accept) {
        const rules = accept.split(',').map((r) => r.trim().toLowerCase());
        const ext = `.${file.name.split('.').pop()?.toLowerCase() || ''}`;
        const mime = file.type.toLowerCase();
        const matches = rules.some((rule) => {
          if (rule.endsWith('/*')) return mime.startsWith(rule.slice(0, -1));
          if (rule.startsWith('.')) return ext === rule;
          return mime === rule;
        });
        if (!matches) {
          setError(`"${file.name}" is not an accepted file format.`);
          continue;
        }
      }
      accepted.push(file);
    }
    if (accepted.length === 0) return;
    onFilesChange(multiple ? [...files, ...accepted] : [accepted[0]]);
  };

  const move = (index: number, delta: number) => {
    const next = [...files];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onFilesChange(next);
  };

  const remove = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          validateAndAdd(e.dataTransfer.files);
        }}
        className={`relative rounded-xl border-2 border-dashed px-6 py-10 text-center cursor-pointer transition-colors ${
          dragging
            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 hover:border-blue-500 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-slate-900'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            validateAndAdd(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="w-12 h-12 rounded-xl bg-blue-600/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-3">
          <UploadCloud className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {hint || `${accept ? `Accepted: ${accept}` : 'Any supported file'} · Max ${maxSizeMb} MB`}
        </p>
      </div>

      {error && (
        <div className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      {files.length > 0 && (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {files.map((file, idx) => (
            <li key={`${file.name}-${file.size}-${idx}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <FileIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 dark:text-slate-100 truncate">{file.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{formatBytes(file.size)}</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {reorderable && files.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move up"
                      className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, 1)}
                      disabled={idx === files.length - 1}
                      aria-label="Move down"
                      className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  aria-label="Remove file"
                  className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
