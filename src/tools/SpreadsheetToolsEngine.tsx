import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { PDFDocument, PageSizes, StandardFonts, rgb } from 'pdf-lib';
import { Download, Loader2, Search, ArrowUpDown } from 'lucide-react';
import { DropZone } from '../components/DropZone';
import { baseNameWithoutExt, downloadBlob, downloadText } from '../lib/format';
import { isTextSpreadsheetName, validateBinarySpreadsheetBytes } from '../lib/spreadsheetValidation';

function flattenObject(obj: Record<string, unknown>, prefix = ''): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenObject(v as Record<string, unknown>, key));
    } else if (Array.isArray(v)) {
      out[key] = v.map((item) => (typeof item === 'object' ? JSON.stringify(item) : String(item))).join(', ');
    } else {
      out[key] = (v as string | number | boolean | null) ?? '';
    }
  }
  return out;
}

export const SpreadsheetToolsEngine: React.FC<{ slug: string; onRun?: () => void }> = ({ slug, onRun }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [rows, setRows] = useState<string[][]>([]);
  const [jsonInput, setJsonInput] = useState(
    '[\n  { "id": 1, "product": "Wireless Mouse", "price": 29.99, "stock": 140 },\n  { "id": 2, "product": "Mechanical Keyboard", "price": 89.5, "stock": 52 },\n  { "id": 3, "product": "USB-C Hub", "price": 42.0, "stock": 88 }\n]'
  );
  const [flatten, setFlatten] = useState(true);
  const [mergeMode, setMergeMode] = useState<'sheets' | 'combine'>('combine');
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [search, setSearch] = useState('');
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFiles([]);
    setWorkbook(null);
    setSheetNames([]);
    setSelectedSheet('');
    setRows([]);
    setError(null);
    setSearch('');
    setPage(1);
  }, [slug]);

  useEffect(() => {
    if (files.length === 0 || slug === 'excel-file-merger' || slug === 'json-to-excel') return;
    const f = files[0];
    setError(null);
    void (async () => {
      try {
        if (isTextSpreadsheetName(f.name)) {
          const text = await f.text();
          const parsed = Papa.parse<string[]>(text, { skipEmptyLines: true });
          const data = parsed.data || [];
          const wb = XLSX.utils.book_new();
          const ws = XLSX.utils.aoa_to_sheet(data);
          XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
          setWorkbook(wb);
          setSheetNames(['Sheet1']);
          setSelectedSheet('Sheet1');
          setRows(data);
        } else {
          const buf = await f.arrayBuffer();
          const check = validateBinarySpreadsheetBytes(new Uint8Array(buf), f.name);
          if (!check.valid) {
            setWorkbook(null);
            setSheetNames([]);
            setSelectedSheet('');
            setRows([]);
            setError(check.error || 'Invalid spreadsheet file.');
            return;
          }
          const wb = XLSX.read(buf, { type: 'array' });
          setWorkbook(wb);
          setSheetNames(wb.SheetNames);
          const first = wb.SheetNames[0] || '';
          setSelectedSheet(first);
          if (first) {
            const aoa = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1, defval: '' });
            setRows(aoa.map((r) => r.map((c) => String(c ?? ''))));
          }
        }
      } catch (e) {
        setWorkbook(null);
        setSheetNames([]);
        setSelectedSheet('');
        setRows([]);
        setError(e instanceof Error ? e.message : 'Unable to parse spreadsheet file.');
      }
    })();
  }, [files, slug]);

  const handleSheetChange = (name: string) => {
    setSelectedSheet(name);
    if (workbook && workbook.Sheets[name]) {
      const aoa = XLSX.utils.sheet_to_json<string[]>(workbook.Sheets[name], { header: 1, defval: '' });
      setRows(aoa.map((r) => r.map((c) => String(c ?? ''))));
      setPage(1);
    }
  };

  const headers = rows[0] || [];
  const dataRows = useMemo(() => {
    let list = rows.slice(1);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((r) => r.some((cell) => cell.toLowerCase().includes(q)));
    }
    if (sortCol !== null) {
      list = [...list].sort((a, b) => {
        const av = a[sortCol] ?? '';
        const bv = b[sortCol] ?? '';
        const na = Number(av);
        const nb = Number(bv);
        const cmp = !Number.isNaN(na) && !Number.isNaN(nb) && av !== '' && bv !== ''
          ? na - nb
          : av.localeCompare(bv);
        return sortAsc ? cmp : -cmp;
      });
    }
    return list;
  }, [rows, search, sortCol, sortAsc]);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(dataRows.length / pageSize));
  const pagedRows = dataRows.slice((page - 1) * pageSize, page * pageSize);

  const exportCsv = () => {
    const csv = Papa.unparse([headers, ...dataRows]);
    downloadText(csv, `${files[0] ? baseNameWithoutExt(files[0].name) : 'nirmaan-sheet'}.csv`, 'text/csv;charset=utf-8');
    onRun?.();
  };

  const exportXlsx = (wbToSave?: XLSX.WorkBook, filename?: string) => {
    const wb = wbToSave || workbook;
    if (!wb) return;
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(
      new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      filename || `${files[0] ? baseNameWithoutExt(files[0].name) : 'nirmaan-sheet'}.xlsx`
    );
    onRun?.();
  };

  const exportJson = () => {
    const objects = dataRows.map((r) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => { obj[h || `col_${i + 1}`] = r[i] ?? ''; });
      return obj;
    });
    downloadText(JSON.stringify(objects, null, 2), 'nirmaan-data.json', 'application/json');
    onRun?.();
  };

  const handleJsonToExcel = () => {
    setError(null);
    try {
      const parsed = JSON.parse(jsonInput);
      let arr: unknown[] = [];
      if (Array.isArray(parsed)) arr = parsed;
      else if (parsed && typeof parsed === 'object') {
        const firstArray = Object.values(parsed as Record<string, unknown>).find((v) => Array.isArray(v));
        arr = Array.isArray(firstArray) ? firstArray : [parsed];
      }
      if (arr.length === 0) throw new Error('JSON contains no rows to convert.');
      const normalized = arr.map((item) => {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          return flatten ? flattenObject(item as Record<string, unknown>) : (item as Record<string, unknown>);
        }
        return { value: String(item) };
      });
      const ws = XLSX.utils.json_to_sheet(normalized);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Data');
      exportXlsx(wb, 'nirmaan-json.xlsx');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON format.');
    }
  };

  const handleMergeExcel = async () => {
    if (files.length < 2) {
      setError('Upload at least two Excel or CSV files to merge.');
      return;
    }
    setProcessing(true);
    setError(null);
    try {
      const outWb = XLSX.utils.book_new();
      if (mergeMode === 'sheets') {
        const usedNames = new Set<string>();
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const buf = await f.arrayBuffer();
          if (!isTextSpreadsheetName(f.name)) {
            const check = validateBinarySpreadsheetBytes(new Uint8Array(buf), f.name);
            if (!check.valid) throw new Error(check.error || 'Invalid spreadsheet file.');
          }
          const wb = XLSX.read(buf, { type: 'array' });
          const firstSheet = wb.SheetNames[0];
          const rawBase = (baseNameWithoutExt(f.name) || `Sheet${i + 1}`).replace(/[\[\]\*\?\/\\:]/g, '_').slice(0, 27);
          let sheetName = rawBase;
          let suffix = 2;
          while (usedNames.has(sheetName.toLowerCase())) {
            sheetName = `${rawBase.slice(0, 24)}_${suffix++}`;
          }
          usedNames.add(sheetName.toLowerCase());
          XLSX.utils.book_append_sheet(outWb, wb.Sheets[firstSheet], sheetName.slice(0, 31));
        }
      } else {
        const combined: Record<string, unknown>[] = [];
        for (const f of files) {
          const buf = await f.arrayBuffer();
          if (!isTextSpreadsheetName(f.name)) {
            const check = validateBinarySpreadsheetBytes(new Uint8Array(buf), f.name);
            if (!check.valid) throw new Error(check.error || 'Invalid spreadsheet file.');
          }
          const wb = XLSX.read(buf, { type: 'array' });
          const firstSheet = wb.SheetNames[0];
          const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], { defval: '' });
          json.forEach((row) => combined.push({ _sourceFile: f.name, ...row }));
        }
        const ws = XLSX.utils.json_to_sheet(combined);
        XLSX.utils.book_append_sheet(outWb, ws, 'Merged');
      }
      exportXlsx(outWb, 'nirmaan-merged.xlsx');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Merge failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleXlsxToPdf = async () => {
    if (rows.length === 0) return;
    setProcessing(true);
    setError(null);
    try {
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const [pw, ph] = orientation === 'landscape'
        ? [PageSizes.A4[1], PageSizes.A4[0]]
        : PageSizes.A4;

      const margin = 32;
      const colCount = Math.max(1, Math.min(headers.length, 10));
      const colW = (pw - margin * 2) / colCount;
      const rowH = 18;
      let page = pdfDoc.addPage([pw, ph]);
      let y = ph - margin;

      const drawRow = (vals: string[], isHeader: boolean) => {
        if (y - rowH < margin) {
          page = pdfDoc.addPage([pw, ph]);
          y = ph - margin;
        }
        if (isHeader) {
          page.drawRectangle({ x: margin, y: y - rowH + 4, width: pw - margin * 2, height: rowH, color: rgb(0.93, 0.96, 1) });
        }
        for (let c = 0; c < colCount; c++) {
          const text = String(vals[c] ?? '').replace(/[^\x20-\x7E]/g, ' ').slice(0, Math.floor(colW / 4.2));
          page.drawText(text, {
            x: margin + c * colW + 4,
            y: y - 9,
            size: isHeader ? 8 : 7.5,
            font: isHeader ? fontBold : font,
            color: isHeader ? rgb(0.1, 0.25, 0.55) : rgb(0.15, 0.18, 0.24),
          });
        }
        y -= rowH;
      };

      drawRow(headers, true);
      for (const r of dataRows.slice(0, 500)) {
        drawRow(r, false);
      }

      const bytes = await pdfDoc.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        `${files[0] ? baseNameWithoutExt(files[0].name) : 'nirmaan-table'}.pdf`
      );
      onRun?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF generation failed.');
    } finally {
      setProcessing(false);
    }
  };

  if (slug === 'json-to-excel') {
    return (
      <div className="space-y-4">
        <DropZone
          accept=".json,application/json"
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            if (next[0]) void next[0].text().then(setJsonInput);
          }}
          label="Optionally upload a .json file, or paste JSON below"
        />
        <textarea
          rows={10}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <label className="inline-flex items-center gap-2 text-sm cursor-pointer text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} className="rounded" />
          Flatten nested objects (dot-notation columns)
        </label>
        {error && <div className="text-sm text-red-600 dark:text-red-400">{error}</div>}
        <button type="button" onClick={handleJsonToExcel} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
          <Download className="w-4 h-4" /> Convert & Download XLSX
        </button>
      </div>
    );
  }

  if (slug === 'excel-file-merger') {
    return (
      <div className="space-y-4">
        <DropZone
          accept=".xlsx,.xls,.csv"
          multiple
          reorderable
          files={files}
          onFilesChange={setFiles}
          label="Drop 2 or more Excel (.xlsx/.xls) or CSV files to merge"
        />
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setMergeMode('combine')} className={`px-4 py-2 rounded-lg text-sm font-medium border ${mergeMode === 'combine' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'}`}>
            Combine into one master sheet
          </button>
          <button type="button" onClick={() => setMergeMode('sheets')} className={`px-4 py-2 rounded-lg text-sm font-medium border ${mergeMode === 'sheets' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'}`}>
            Keep as separate worksheet tabs
          </button>
        </div>
        {error && <div className="text-sm text-red-600 dark:text-red-400">{error}</div>}
        <button type="button" onClick={handleMergeExcel} disabled={processing || files.length < 2} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium">
          {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Merge & Download XLSX
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <DropZone
        accept={slug === 'excel-to-csv' ? '.xlsx,.xls,.ods' : slug === 'csv-to-excel' ? '.csv,.tsv,.txt' : '.csv,.tsv,.xlsx,.xls'}
        files={files}
        onFilesChange={setFiles}
        label={`Drop your ${slug === 'csv-to-excel' ? 'CSV' : 'Excel or CSV'} file here`}
      />

      {error && <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300">{error}</div>}

      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {sheetNames.length > 1 && (
                <select value={selectedSheet} onChange={(e) => handleSheetChange(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  {sheetNames.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              )}
              {slug === 'xlsx-to-pdf' && (
                <select value={orientation} onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait')} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="landscape">Landscape PDF</option>
                  <option value="portrait">Portrait PDF</option>
                </select>
              )}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  placeholder="Filter rows..."
                  className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {slug === 'excel-to-csv' && (
                <button type="button" onClick={exportCsv} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                  <Download className="w-4 h-4" /> Download CSV
                </button>
              )}
              {slug === 'csv-to-excel' && (
                <button type="button" onClick={() => exportXlsx()} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                  <Download className="w-4 h-4" /> Download XLSX
                </button>
              )}
              {slug === 'xlsx-to-pdf' && (
                <button type="button" onClick={handleXlsxToPdf} disabled={processing} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">
                  {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Export PDF
                </button>
              )}
              {slug === 'csv-viewer' && (
                <>
                  <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium">
                    <Download className="w-3.5 h-3.5" /> Filtered CSV
                  </button>
                  <button type="button" onClick={exportJson} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
                    JSON
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                <tr>
                  {headers.map((h, i) => (
                    <th key={i} className="px-3 py-2.5 text-left font-semibold whitespace-nowrap border-b border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          if (sortCol === i) setSortAsc(!sortAsc);
                          else { setSortCol(i); setSortAsc(true); }
                        }}
                        className="inline-flex items-center gap-1 hover:text-blue-600"
                      >
                        {h || `Col ${i + 1}`}
                        <ArrowUpDown className="w-3 h-3 opacity-50" />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {pagedRows.map((row, ri) => (
                  <tr key={ri} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                    {headers.map((_, ci) => (
                      <td key={ci} className="px-3 py-2 whitespace-nowrap text-slate-700 dark:text-slate-300 max-w-[260px] truncate">
                        {row[ci] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>Showing {pagedRows.length} of {dataRows.length} rows · {headers.length} columns</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40">Prev</button>
              <span>{page} / {totalPages}</span>
              <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40">Next</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
