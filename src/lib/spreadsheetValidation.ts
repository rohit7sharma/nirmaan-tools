export interface SpreadsheetValidationResult {
  valid: boolean;
  format?: 'xlsx' | 'xls';
  error?: string;
}

const ZIP_SIGNATURES: number[][] = [
  [0x50, 0x4b, 0x03, 0x04], // Standard ZIP local file header (PK\x03\x04)
  [0x50, 0x4b, 0x05, 0x06], // Empty ZIP end-of-central-directory (PK\x05\x06)
  [0x50, 0x4b, 0x07, 0x08], // Spanned ZIP archive header (PK\x07\x08)
];

const OLE2_SIGNATURE: number[] = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

function startsWithSignature(bytes: Uint8Array, sig: number[]): boolean {
  if (bytes.length < sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) return false;
  }
  return true;
}

export function isTextSpreadsheetName(filename: string): boolean {
  const lower = filename.toLowerCase();
  return lower.endsWith('.csv') || lower.endsWith('.tsv') || lower.endsWith('.txt');
}

export function validateBinarySpreadsheetBytes(
  bytes: Uint8Array,
  filename: string
): SpreadsheetValidationResult {
  const lower = filename.toLowerCase();
  const isZip = ZIP_SIGNATURES.some((sig) => startsWithSignature(bytes, sig));
  const isOle2 = startsWithSignature(bytes, OLE2_SIGNATURE);

  if (bytes.length === 0) {
    return { valid: false, error: `"${filename}" is empty and cannot be parsed as a spreadsheet.` };
  }

  if (isZip) {
    return { valid: true, format: 'xlsx' };
  }
  if (isOle2) {
    return { valid: true, format: 'xls' };
  }

  if (lower.endsWith('.xlsx') || lower.endsWith('.xlsm') || lower.endsWith('.xls')) {
    return {
      valid: false,
      error: `"${filename}" is not a valid Excel spreadsheet (missing XLSX ZIP or XLS OLE2 file signature). If it contains plain text, rename it to .csv.`,
    };
  }

  return {
    valid: false,
    error: `"${filename}" is not a supported spreadsheet format. Please upload a valid .xlsx, .xls, .csv, or .tsv file.`,
  };
}
