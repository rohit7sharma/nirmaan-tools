import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, Check } from 'lucide-react';
import { copyToClipboard } from '../lib/format';

interface UnitItem {
  id: string;
  label: string;
  symbol: string;
  factor?: number; // multiplier to base unit
}

interface UnitCategoryConfig {
  baseLabel: string;
  units: UnitItem[];
  defaultFrom: string;
  defaultTo: string;
  convertTemp?: boolean;
}

const UNIT_CONFIGS: Record<string, UnitCategoryConfig> = {
  'length-converter': {
    baseLabel: 'meter',
    defaultFrom: 'm',
    defaultTo: 'ft',
    units: [
      { id: 'mm', label: 'Millimeter', symbol: 'mm', factor: 0.001 },
      { id: 'cm', label: 'Centimeter', symbol: 'cm', factor: 0.01 },
      { id: 'm', label: 'Meter', symbol: 'm', factor: 1 },
      { id: 'km', label: 'Kilometer', symbol: 'km', factor: 1000 },
      { id: 'in', label: 'Inch', symbol: 'in', factor: 0.0254 },
      { id: 'ft', label: 'Foot', symbol: 'ft', factor: 0.3048 },
      { id: 'yd', label: 'Yard', symbol: 'yd', factor: 0.9144 },
      { id: 'mi', label: 'Mile', symbol: 'mi', factor: 1609.344 },
      { id: 'nmi', label: 'Nautical Mile', symbol: 'nmi', factor: 1852 },
    ],
  },
  'weight-converter': {
    baseLabel: 'kilogram',
    defaultFrom: 'kg',
    defaultTo: 'lb',
    units: [
      { id: 'mg', label: 'Milligram', symbol: 'mg', factor: 0.000001 },
      { id: 'g', label: 'Gram', symbol: 'g', factor: 0.001 },
      { id: 'kg', label: 'Kilogram', symbol: 'kg', factor: 1 },
      { id: 't', label: 'Metric Ton', symbol: 't', factor: 1000 },
      { id: 'oz', label: 'Ounce', symbol: 'oz', factor: 0.028349523125 },
      { id: 'lb', label: 'Pound', symbol: 'lb', factor: 0.45359237 },
      { id: 'st', label: 'Stone', symbol: 'st', factor: 6.35029318 },
      { id: 'ust', label: 'US Short Ton', symbol: 'ton', factor: 907.18474 },
    ],
  },
  'temperature-converter': {
    baseLabel: 'Celsius',
    defaultFrom: 'c',
    defaultTo: 'f',
    convertTemp: true,
    units: [
      { id: 'c', label: 'Celsius', symbol: '°C' },
      { id: 'f', label: 'Fahrenheit', symbol: '°F' },
      { id: 'k', label: 'Kelvin', symbol: 'K' },
      { id: 'r', label: 'Rankine', symbol: '°R' },
    ],
  },
  'area-converter': {
    baseLabel: 'square meter',
    defaultFrom: 'sqft',
    defaultTo: 'sqm',
    units: [
      { id: 'sqcm', label: 'Square Centimeter', symbol: 'cm²', factor: 0.0001 },
      { id: 'sqm', label: 'Square Meter', symbol: 'm²', factor: 1 },
      { id: 'sqkm', label: 'Square Kilometer', symbol: 'km²', factor: 1_000_000 },
      { id: 'sqin', label: 'Square Inch', symbol: 'in²', factor: 0.00064516 },
      { id: 'sqft', label: 'Square Foot', symbol: 'ft²', factor: 0.09290304 },
      { id: 'sqyd', label: 'Square Yard', symbol: 'yd²', factor: 0.83612736 },
      { id: 'acre', label: 'Acre', symbol: 'ac', factor: 4046.8564224 },
      { id: 'ha', label: 'Hectare', symbol: 'ha', factor: 10000 },
      { id: 'sqmi', label: 'Square Mile', symbol: 'mi²', factor: 2_589_988.110336 },
    ],
  },
  'volume-converter': {
    baseLabel: 'liter',
    defaultFrom: 'l',
    defaultTo: 'usgal',
    units: [
      { id: 'ml', label: 'Milliliter', symbol: 'mL', factor: 0.001 },
      { id: 'l', label: 'Liter', symbol: 'L', factor: 1 },
      { id: 'm3', label: 'Cubic Meter', symbol: 'm³', factor: 1000 },
      { id: 'tsp', label: 'US Teaspoon', symbol: 'tsp', factor: 0.00492892159375 },
      { id: 'tbsp', label: 'US Tablespoon', symbol: 'tbsp', factor: 0.01478676478125 },
      { id: 'floz', label: 'US Fluid Ounce', symbol: 'fl oz', factor: 0.0295735295625 },
      { id: 'cup', label: 'US Cup', symbol: 'cup', factor: 0.2365882365 },
      { id: 'pt', label: 'US Pint', symbol: 'pt', factor: 0.473176473 },
      { id: 'qt', label: 'US Quart', symbol: 'qt', factor: 0.946352946 },
      { id: 'usgal', label: 'US Gallon', symbol: 'gal (US)', factor: 3.785411784 },
      { id: 'ukgal', label: 'Imperial Gallon', symbol: 'gal (UK)', factor: 4.54609 },
    ],
  },
  'speed-converter': {
    baseLabel: 'm/s',
    defaultFrom: 'kmh',
    defaultTo: 'mph',
    units: [
      { id: 'ms', label: 'Meters per second', symbol: 'm/s', factor: 1 },
      { id: 'kmh', label: 'Kilometers per hour', symbol: 'km/h', factor: 1 / 3.6 },
      { id: 'mph', label: 'Miles per hour', symbol: 'mph', factor: 0.44704 },
      { id: 'fts', label: 'Feet per second', symbol: 'ft/s', factor: 0.3048 },
      { id: 'kn', label: 'Knot', symbol: 'kn', factor: 0.5144444444 },
      { id: 'mach', label: 'Mach (20°C dry air)', symbol: 'Ma', factor: 343 },
    ],
  },
  'time-converter': {
    baseLabel: 'second',
    defaultFrom: 'hr',
    defaultTo: 'min',
    units: [
      { id: 'ms', label: 'Millisecond', symbol: 'ms', factor: 0.001 },
      { id: 's', label: 'Second', symbol: 's', factor: 1 },
      { id: 'min', label: 'Minute', symbol: 'min', factor: 60 },
      { id: 'hr', label: 'Hour', symbol: 'hr', factor: 3600 },
      { id: 'day', label: 'Day', symbol: 'd', factor: 86400 },
      { id: 'wk', label: 'Week', symbol: 'wk', factor: 604800 },
      { id: 'mo', label: 'Month (avg 30.44d)', symbol: 'mo', factor: 2629746 },
      { id: 'yr', label: 'Year (365.24d)', symbol: 'yr', factor: 31556952 },
    ],
  },
  'data-storage-converter': {
    baseLabel: 'byte',
    defaultFrom: 'gb',
    defaultTo: 'gib',
    units: [
      { id: 'bit', label: 'Bit', symbol: 'b', factor: 0.125 },
      { id: 'b', label: 'Byte', symbol: 'B', factor: 1 },
      { id: 'kb', label: 'Kilobyte (1000)', symbol: 'KB', factor: 1e3 },
      { id: 'mb', label: 'Megabyte (1000)', symbol: 'MB', factor: 1e6 },
      { id: 'gb', label: 'Gigabyte (1000)', symbol: 'GB', factor: 1e9 },
      { id: 'tb', label: 'Terabyte (1000)', symbol: 'TB', factor: 1e12 },
      { id: 'pb', label: 'Petabyte (1000)', symbol: 'PB', factor: 1e15 },
      { id: 'kib', label: 'Kibibyte (1024)', symbol: 'KiB', factor: 1024 },
      { id: 'mib', label: 'Mebibyte (1024)', symbol: 'MiB', factor: 1024 ** 2 },
      { id: 'gib', label: 'Gibibyte (1024)', symbol: 'GiB', factor: 1024 ** 3 },
      { id: 'tib', label: 'Tebibyte (1024)', symbol: 'TiB', factor: 1024 ** 4 },
    ],
  },
  'pressure-converter': {
    baseLabel: 'pascal',
    defaultFrom: 'psi',
    defaultTo: 'bar',
    units: [
      { id: 'pa', label: 'Pascal', symbol: 'Pa', factor: 1 },
      { id: 'kpa', label: 'Kilopascal', symbol: 'kPa', factor: 1000 },
      { id: 'mpa', label: 'Megapascal', symbol: 'MPa', factor: 1_000_000 },
      { id: 'bar', label: 'Bar', symbol: 'bar', factor: 100_000 },
      { id: 'psi', label: 'PSI', symbol: 'psi', factor: 6894.757293168 },
      { id: 'atm', label: 'Atmosphere', symbol: 'atm', factor: 101325 },
      { id: 'torr', label: 'Torr / mmHg', symbol: 'mmHg', factor: 133.3223684 },
    ],
  },
  'energy-converter': {
    baseLabel: 'joule',
    defaultFrom: 'kcal',
    defaultTo: 'kj',
    units: [
      { id: 'j', label: 'Joule', symbol: 'J', factor: 1 },
      { id: 'kj', label: 'Kilojoule', symbol: 'kJ', factor: 1000 },
      { id: 'cal', label: 'Calorie (small)', symbol: 'cal', factor: 4.184 },
      { id: 'kcal', label: 'Kilocalorie (Food)', symbol: 'kcal', factor: 4184 },
      { id: 'wh', label: 'Watt-hour', symbol: 'Wh', factor: 3600 },
      { id: 'kwh', label: 'Kilowatt-hour', symbol: 'kWh', factor: 3_600_000 },
      { id: 'btu', label: 'BTU (IT)', symbol: 'BTU', factor: 1055.05585 },
      { id: 'ftlb', label: 'Foot-pound', symbol: 'ft·lb', factor: 1.35581795 },
    ],
  },
  'power-converter': {
    baseLabel: 'watt',
    defaultFrom: 'kw',
    defaultTo: 'hp',
    units: [
      { id: 'w', label: 'Watt', symbol: 'W', factor: 1 },
      { id: 'kw', label: 'Kilowatt', symbol: 'kW', factor: 1000 },
      { id: 'mw', label: 'Megawatt', symbol: 'MW', factor: 1_000_000 },
      { id: 'hp', label: 'Mechanical Horsepower', symbol: 'hp', factor: 745.699872 },
      { id: 'ps', label: 'Metric Horsepower', symbol: 'PS', factor: 735.49875 },
      { id: 'btuh', label: 'BTU per hour', symbol: 'BTU/h', factor: 0.29307107 },
    ],
  },
  'angle-converter': {
    baseLabel: 'degree',
    defaultFrom: 'deg',
    defaultTo: 'rad',
    units: [
      { id: 'deg', label: 'Degree', symbol: '°', factor: 1 },
      { id: 'rad', label: 'Radian', symbol: 'rad', factor: 180 / Math.PI },
      { id: 'grad', label: 'Gradian', symbol: 'gon', factor: 0.9 },
      { id: 'turn', label: 'Turn / Revolution', symbol: 'turn', factor: 360 },
      { id: 'arcmin', label: 'Arcminute', symbol: '′', factor: 1 / 60 },
      { id: 'arcsec', label: 'Arcsecond', symbol: '″', factor: 1 / 3600 },
    ],
  },
  'fuel-efficiency-converter': {
    baseLabel: 'km/L',
    defaultFrom: 'mpgus',
    defaultTo: 'kml',
    units: [
      { id: 'kml', label: 'Kilometers per liter', symbol: 'km/L' },
      { id: 'mpgus', label: 'Miles per gallon (US)', symbol: 'mpg (US)' },
      { id: 'mpguk', label: 'Miles per gallon (UK)', symbol: 'mpg (UK)' },
      { id: 'l100', label: 'Liters per 100 km', symbol: 'L/100km' },
    ],
  },
};

function convertFuel(val: number, from: string, to: string): number {
  if (!Number.isFinite(val) || val <= 0) return NaN;
  if (from === to) return val;
  let kml = val;
  if (from === 'mpgus') kml = val * 0.425143707;
  else if (from === 'mpguk') kml = val * 0.35400619;
  else if (from === 'l100') kml = 100 / val;
  if (to === 'kml') return kml;
  if (to === 'mpgus') return kml / 0.425143707;
  if (to === 'mpguk') return kml / 0.35400619;
  if (to === 'l100') return 100 / kml;
  return kml;
}

const NumberBaseConverter: React.FC<{ onRun?: () => void }> = ({ onRun }) => {
  const [dec, setDec] = useState('255');
  const [err, setErr] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const safeValue = useMemo(() => {
    try {
      const cleaned = dec.trim();
      if (!cleaned) return null;
      return BigInt(cleaned);
    } catch {
      return null;
    }
  }, [dec]);

  const updateFromBase = (raw: string, base: 2 | 8 | 10 | 16) => {
    const clean = raw.trim().replace(/^0[bBxXoO]/, '').replace(/\s+/g, '');
    if (!clean) { setDec(''); setErr(null); return; }
    try {
      const prefix = base === 2 ? '0b' : base === 8 ? '0o' : base === 16 ? '0x' : '';
      const val = BigInt(prefix + clean);
      setDec(val.toString(10));
      setErr(null);
      onRun?.();
    } catch {
      setErr(`Invalid base-${base} digit.`);
    }
  };

  const fields: { id: string; label: string; base: 2 | 8 | 10 | 16; value: string }[] = [
    { id: 'dec', label: 'Decimal (Base 10)', base: 10, value: safeValue !== null ? safeValue.toString(10) : dec },
    { id: 'bin', label: 'Binary (Base 2)', base: 2, value: safeValue !== null ? safeValue.toString(2) : '' },
    { id: 'hex', label: 'Hexadecimal (Base 16)', base: 16, value: safeValue !== null ? safeValue.toString(16).toUpperCase() : '' },
    { id: 'oct', label: 'Octal (Base 8)', base: 8, value: safeValue !== null ? safeValue.toString(8) : '' },
  ];

  const handleCopy = async (id: string, val: string) => {
    if (await copyToClipboard(val)) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((f) => (
          <div key={f.id} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{f.label}</label>
              <button type="button" onClick={() => handleCopy(f.id, f.value)} className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                {copiedId === f.id ? 'Copied' : 'Copy'}
              </button>
            </div>
            <input
              type="text"
              value={f.value}
              onChange={(e) => updateFromBase(e.target.value, f.base)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        ))}
      </div>
      {err && <p className="text-xs text-red-600 dark:text-red-400">{err}</p>}
      <p className="text-xs text-slate-500 dark:text-slate-400">Uses native arbitrary-precision BigInt math so 64-bit and larger integers convert without rounding loss.</p>
    </div>
  );
};

function toCelsius(val: number, unit: string): number {
  if (unit === 'c') return val;
  if (unit === 'f') return ((val - 32) * 5) / 9;
  if (unit === 'k') return val - 273.15;
  if (unit === 'r') return ((val - 491.67) * 5) / 9;
  return val;
}

function fromCelsius(c: number, unit: string): number {
  if (unit === 'c') return c;
  if (unit === 'f') return (c * 9) / 5 + 32;
  if (unit === 'k') return c + 273.15;
  if (unit === 'r') return ((c + 273.15) * 9) / 5;
  return c;
}

function formatSmart(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e9 || abs < 1e-6) return n.toExponential(6).replace(/\.?0+e/, 'e');
  return Number(n.toPrecision(10)).toString();
}

export const UnitConverterEngine: React.FC<{ slug: string; onRun?: () => void }> = ({ slug, onRun }) => {
  if (slug === 'number-base-converter') {
    return <NumberBaseConverter onRun={onRun} />;
  }
  const config = UNIT_CONFIGS[slug] || UNIT_CONFIGS['length-converter'];
  const [inputValue, setInputValue] = useState<string>('1');
  const [fromUnit, setFromUnit] = useState<string>(config.defaultFrom);
  const [toUnit, setToUnit] = useState<string>(config.defaultTo);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const numericValue = parseFloat(inputValue);

  const convert = (val: number, from: string, to: string): number => {
    if (!Number.isFinite(val)) return NaN;
    if (config.convertTemp) {
      return fromCelsius(toCelsius(val, from), to);
    }
    if (slug === 'fuel-efficiency-converter') {
      return convertFuel(val, from, to);
    }
    const f = config.units.find((u) => u.id === from)?.factor ?? 1;
    const t = config.units.find((u) => u.id === to)?.factor ?? 1;
    return (val * f) / t;
  };

  const result = useMemo(() => convert(numericValue, fromUnit, toUnit), [numericValue, fromUnit, toUnit, slug]);

  const allEquivalents = useMemo(() => {
    return config.units.map((u) => ({
      ...u,
      value: convert(numericValue, fromUnit, u.id),
    }));
  }, [numericValue, fromUnit, slug]);

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      onRun?.();
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  const swap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
    onRun?.();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-end">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">From</label>
          <input
            type="number"
            step="any"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            placeholder="Enter value"
          />
          <select
            value={fromUnit}
            onChange={(e) => setFromUnit(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {config.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={swap}
          aria-label="Swap units"
          className="h-11 w-11 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 flex items-center justify-center mx-auto mb-1 transition-colors"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">To</label>
          <div className="relative">
            <div className="w-full rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 px-4 py-3 pr-12 text-lg font-bold font-mono tabular-nums text-blue-900 dark:text-blue-100 min-h-[54px] flex items-center overflow-x-auto">
              {formatSmart(result)}
            </div>
            <button
              type="button"
              onClick={() => handleCopy('main', formatSmart(result))}
              aria-label="Copy converted result"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60"
            >
              {copiedId === 'main' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <select
            value={toUnit}
            onChange={(e) => setToUnit(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {config.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick comparison table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            All equivalent values
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click Copy on any row
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {allEquivalents.map((row) => {
                const formatted = formatSmart(row.value);
                return (
                  <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/50">
                    <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300 font-medium">
                      {row.label}
                      <span className="ml-1.5 text-xs text-slate-400">({row.symbol})</span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {formatted}
                    </td>
                    <td className="px-4 py-2.5 text-right w-20">
                      <button
                        type="button"
                        onClick={() => handleCopy(row.id, formatted)}
                        className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                      >
                        {copiedId === row.id ? 'Copied' : 'Copy'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
