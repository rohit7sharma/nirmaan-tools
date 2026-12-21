import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { explainCron, parseCronExpression } from '../src/lib/cronExplainer';
import { isTextSpreadsheetName, validateBinarySpreadsheetBytes } from '../src/lib/spreadsheetValidation';

let passed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (err) {
    console.error(`FAIL  ${name}`);
    console.error('  ', err instanceof Error ? err.message : err);
    process.exitCode = 1;
  }
}

// --- Cron Expression Explainer Tests ---

test('cron: */15 9-17 * * 1-5 includes 9 AM–5 PM hour range and weekdays', () => {
  const res = parseCronExpression('*/15 9-17 * * 1-5');
  assert.equal(res.valid, true);
  assert.ok(res.explanation, 'expected explanation');
  assert.match(res.explanation, /every 15 minutes/i);
  assert.match(res.explanation, /9\s*AM/i);
  assert.match(res.explanation, /5\s*PM/i);
  assert.match(res.explanation, /9[–-]17/);
  assert.match(res.explanation, /Mon[–-]Fri|weekday/i);
});

test('cron: common valid presets (wildcards, specific time, dom, dow)', () => {
  assert.equal(explainCron('* * * * *'), 'Every minute');
  assert.equal(explainCron('*/5 * * * *'), 'Every 5 minutes');
  assert.equal(explainCron('0 * * * *'), 'At minute 0 past every hour');
  assert.match(explainCron('0 9 * * 1-5'), /At 09:00.*Mon–Fri/i);
  assert.match(explainCron('0 0 * * 0'), /At 00:00.*Sunday/i);
  assert.match(explainCron('30 2 1 * *'), /At 02:30.*day 1 of the month/i);
});

test('cron: lists, ranges, steps, and month names', () => {
  const listRes = parseCronExpression('0 9,12,18 * * *');
  assert.equal(listRes.valid, true);
  assert.match(listRes.explanation || '', /09:00, 12:00, and 18:00/);

  const comboRes = parseCronExpression('0-30/10 8-10 1,15 1,6,12 1,3,5');
  assert.equal(comboRes.valid, true);
  assert.match(comboRes.explanation || '', /every 10 minutes/i);
  assert.match(comboRes.explanation || '', /8 AM/i);
  assert.match(comboRes.explanation || '', /10 AM/i);
  assert.match(comboRes.explanation || '', /January, June, and December/i);
  assert.match(comboRes.explanation || '', /Monday, Wednesday, and Friday/i);
});

test('cron: rejects 99 99 99 99 99 with clear validation error', () => {
  const res = parseCronExpression('99 99 99 99 99');
  assert.equal(res.valid, false);
  assert.match(res.error || '', /minute/i);
  assert.match(res.error || '', /0–59/);
});

test('cron: validates every field boundary strictly', () => {
  assert.equal(parseCronExpression('59 23 31 12 7').valid, true);
  assert.equal(parseCronExpression('0 0 1 1 0').valid, true);

  assert.equal(parseCronExpression('60 * * * *').valid, false);
  assert.equal(parseCronExpression('* 24 * * *').valid, false);
  assert.equal(parseCronExpression('* * 0 * *').valid, false);
  assert.equal(parseCronExpression('* * 32 * *').valid, false);
  assert.equal(parseCronExpression('* * * 0 *').valid, false);
  assert.equal(parseCronExpression('* * * 13 *').valid, false);
  assert.equal(parseCronExpression('* * * * 8').valid, false);
});

test('cron: rejects malformed syntax, inverted ranges, zero steps, and wrong field count', () => {
  assert.equal(parseCronExpression('').valid, false);
  assert.equal(parseCronExpression('0 9 * *').valid, false);
  assert.equal(parseCronExpression('0 9 * * * *').valid, false);
  assert.equal(parseCronExpression('*/0 * * * *').valid, false);
  assert.equal(parseCronExpression('17-9 * * * *').valid, false);
  assert.equal(parseCronExpression('abc * * * *').valid, false);
  assert.equal(parseCronExpression('1,,2 * * * *').valid, false);
});

// --- Spreadsheet Signature Validation Tests ---

test('spreadsheet: detects text spreadsheet extensions (.csv, .tsv, .txt)', () => {
  assert.equal(isTextSpreadsheetName('data.CSV'), true);
  assert.equal(isTextSpreadsheetName('report.tsv'), true);
  assert.equal(isTextSpreadsheetName('notes.txt'), true);
  assert.equal(isTextSpreadsheetName('book.xlsx'), false);
  assert.equal(isTextSpreadsheetName('legacy.xls'), false);
});

test('spreadsheet: accepts valid multi-sheet XLSX workbook (ZIP PK signature)', () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Item', 'Qty'], ['Pen', 5]]), 'Sales');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Region', 'Rev'], ['North', 100]]), 'Regions');
  const bytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
  const check = validateBinarySpreadsheetBytes(bytes, 'multi.xlsx');
  assert.equal(check.valid, true);
  assert.equal(check.format, 'xlsx');
});

test('spreadsheet: accepts OLE2 legacy XLS signature', () => {
  const ole2 = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00, 0x00]);
  const check = validateBinarySpreadsheetBytes(ole2, 'legacy.xls');
  assert.equal(check.valid, true);
  assert.equal(check.format, 'xls');
});

test('spreadsheet: rejects plain text renamed to .xlsx, .xls, and empty files', () => {
  const textBytes = new TextEncoder().encode('not an xlsx file');
  const badXlsx = validateBinarySpreadsheetBytes(textBytes, 'fake.xlsx');
  assert.equal(badXlsx.valid, false);
  assert.match(badXlsx.error || '', /signature/i);

  const badXls = validateBinarySpreadsheetBytes(textBytes, 'fake.xls');
  assert.equal(badXls.valid, false);

  const empty = validateBinarySpreadsheetBytes(new Uint8Array(0), 'empty.xlsx');
  assert.equal(empty.valid, false);
  assert.match(empty.error || '', /empty/i);
});

if (!process.exitCode) {
  console.log(`\nAll ${passed} QA fix regression tests passed!`);
}
