export interface CronParseResult {
  valid: boolean;
  explanation?: string;
  error?: string;
}

interface FieldSpec {
  name: string;
  min: number;
  max: number;
}

const FIELDS: FieldSpec[] = [
  { name: 'minute', min: 0, max: 59 },
  { name: 'hour', min: 0, max: 23 },
  { name: 'day of month', min: 1, max: 31 },
  { name: 'month', min: 1, max: 12 },
  { name: 'weekday', min: 0, max: 7 },
];

const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function parseStrictInt(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) ? n : null;
}

function validateCronField(raw: string, spec: FieldSpec): string | null {
  if (!raw) {
    return `Empty ${spec.name} field.`;
  }
  const items = raw.split(',');
  for (const item of items) {
    if (!item) {
      return `Invalid ${spec.name} list "${raw}" (empty entry).`;
    }
    const stepParts = item.split('/');
    if (stepParts.length > 2) {
      return `Invalid ${spec.name} expression "${item}".`;
    }
    const [base, stepStr] = stepParts;
    if (stepStr !== undefined) {
      const step = parseStrictInt(stepStr);
      if (step === null || step <= 0 || step > spec.max - spec.min + 1) {
        return `Invalid step "${stepStr}" in ${spec.name} field (expected 1–${spec.max - spec.min + 1}).`;
      }
    }

    if (base === '*') {
      continue;
    }

    if (base.includes('-')) {
      const rangeParts = base.split('-');
      if (rangeParts.length !== 2) {
        return `Invalid range "${base}" in ${spec.name} field.`;
      }
      const start = parseStrictInt(rangeParts[0]);
      const end = parseStrictInt(rangeParts[1]);
      if (start === null || end === null) {
        return `Invalid numeric range "${base}" in ${spec.name} field.`;
      }
      if (start < spec.min || start > spec.max || end < spec.min || end > spec.max) {
        return `Out-of-range ${spec.name} value in "${base}" (allowed: ${spec.min}–${spec.max}).`;
      }
      if (start > end) {
        return `Invalid ${spec.name} range "${base}" (start ${start} is greater than end ${end}).`;
      }
      continue;
    }

    const val = parseStrictInt(base);
    if (val === null) {
      return `Invalid ${spec.name} token "${base}" (allowed: ${spec.min}–${spec.max}, *, ranges, lists, steps).`;
    }
    if (val < spec.min || val > spec.max) {
      return `Invalid ${spec.name} value "${val}" (allowed: ${spec.min}–${spec.max}).`;
    }
  }
  return null;
}

function formatHour12(h: number): string {
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${period}`;
}

function formatList(items: string[]): string {
  if (items.length <= 1) return items[0] || '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function describeToken(
  token: string,
  unit: string,
  formatSingle: (n: number) => string,
  formatRange?: (a: number, b: number) => string
): string {
  const [base, stepStr] = token.split('/');
  if (base === '*') {
    return stepStr ? `every ${stepStr} ${unit}${stepStr === '1' ? '' : 's'}` : `every ${unit}`;
  }
  if (base.includes('-')) {
    const [aStr, bStr] = base.split('-');
    const a = Number(aStr);
    const b = Number(bStr);
    const rangeLabel = formatRange ? formatRange(a, b) : `${formatSingle(a)}–${formatSingle(b)}`;
    return stepStr ? `every ${stepStr} ${unit}${stepStr === '1' ? '' : 's'} from ${rangeLabel}` : rangeLabel;
  }
  const n = Number(base);
  return stepStr
    ? `every ${stepStr} ${unit}${stepStr === '1' ? '' : 's'} starting at ${formatSingle(n)}`
    : formatSingle(n);
}

function describeFieldList(
  raw: string,
  unit: string,
  formatSingle: (n: number) => string,
  formatRange?: (a: number, b: number) => string
): string {
  const parts = raw.split(',').map((t) => describeToken(t, unit, formatSingle, formatRange));
  return formatList(parts);
}

function isSimpleNumber(raw: string): boolean {
  return /^\d+$/.test(raw);
}

function describeMinuteAndHour(min: string, hr: string): string {
  if (min === '*' && hr === '*') {
    return 'Every minute';
  }
  if (isSimpleNumber(min) && isSimpleNumber(hr)) {
    return `At ${hr.padStart(2, '0')}:${min.padStart(2, '0')}`;
  }

  let minPart = '';
  if (min === '*') {
    minPart = 'Every minute';
  } else if (min.startsWith('*/')) {
    const step = min.slice(2);
    minPart = step === '1' ? 'Every minute' : `Every ${step} minutes`;
  } else if (isSimpleNumber(min)) {
    minPart = `At minute ${Number(min)}`;
  } else {
    minPart = `At minute ${describeFieldList(min, 'minute', (n) => String(n))}`;
  }

  if (hr === '*') {
    if (isSimpleNumber(min) || min.includes(',') || min.includes('-')) {
      return `${minPart} past every hour`;
    }
    return minPart;
  }

  if (hr.startsWith('*/')) {
    const step = hr.slice(2);
    return `${minPart}, every ${step === '1' ? 'hour' : `${step} hours`}`;
  }

  if (hr.includes('-') && !hr.includes(',') && !hr.includes('/')) {
    const [aStr, bStr] = hr.split('-');
    const a = Number(aStr);
    const b = Number(bStr);
    return `${minPart}, between ${formatHour12(a)} and ${formatHour12(b)} (hours ${a}–${b})`;
  }

  const hrDesc = describeFieldList(
    hr,
    'hour',
    (h) => `${String(h).padStart(2, '0')}:00`,
    (a, b) => `${formatHour12(a)}–${formatHour12(b)} (hours ${a}–${b})`
  );
  if (isSimpleNumber(hr)) {
    return `${minPart} past hour ${Number(hr)} (${formatHour12(Number(hr))})`;
  }
  if (hr.includes(',') || hr.includes('-')) {
    return `${minPart}, during hours ${hrDesc}`;
  }
  return `${minPart}, ${hrDesc}`;
}

export function parseCronExpression(expr: string): CronParseResult {
  const trimmed = expr.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Enter a standard 5-field cron expression: minute hour day-of-month month day-of-week.',
    };
  }
  const parts = trimmed.split(/\s+/);
  if (parts.length !== 5) {
    return {
      valid: false,
      error: `Expected 5 fields (minute hour day-of-month month day-of-week), but received ${parts.length}.`,
    };
  }

  for (let i = 0; i < 5; i++) {
    const err = validateCronField(parts[i], FIELDS[i]);
    if (err) {
      return { valid: false, error: err };
    }
  }

  const [min, hr, dom, mon, dow] = parts;
  const bits: string[] = [describeMinuteAndHour(min, hr)];

  if (dom !== '*') {
    bits.push(
      `on day ${describeFieldList(dom, 'day', (n) => String(n))} of the month`
    );
  }
  if (mon !== '*') {
    bits.push(
      `in ${describeFieldList(mon, 'month', (n) => MONTH_NAMES[n] || String(n))}`
    );
  }
  if (dow !== '*') {
    if (dow === '1-5') {
      bits.push('on Mon–Fri (weekdays 1–5)');
    } else if (dow === '0,6' || dow === '6,0' || dow === '6-7') {
      bits.push('on weekends (Sat–Sun)');
    } else {
      bits.push(
        `on ${describeFieldList(
          dow,
          'day',
          (n) => WEEKDAY_NAMES[n] || String(n),
          (a, b) => `${WEEKDAY_SHORT[a] || a}–${WEEKDAY_SHORT[b] || b} (${a}–${b})`
        )}`
      );
    }
  }

  return { valid: true, explanation: bits.join(', ') };
}

export function explainCron(expr: string): string {
  const res = parseCronExpression(expr);
  return res.valid ? res.explanation || '' : res.error || 'Invalid cron expression.';
}
