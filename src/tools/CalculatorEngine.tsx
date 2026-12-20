import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { Download } from 'lucide-react';
import { downloadText, formatCurrency, formatNumber } from '../lib/format';

function Field({
  label,
  value,
  onChange,
  suffix,
  type = 'number',
  step = 'any',
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  suffix?: string;
  type?: string;
  step?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
      <div className="relative">
        <input
          type={type}
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}

function StatBox({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        highlight
          ? 'border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40'
          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
      }`}
    >
      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
      <div className={`text-xl font-bold font-mono tabular-nums mt-1 ${highlight ? 'text-blue-700 dark:text-blue-300' : 'text-slate-900 dark:text-white'}`}>
        {value}
      </div>
    </div>
  );
}

export const CalculatorEngine: React.FC<{ slug: string; onRun?: () => void }> = ({ slug, onRun }) => {
  // Shared states per calculator
  const [pA, setPA] = useState('15');
  const [pB, setPB] = useState('240');
  const [pOld, setPOld] = useState('120');
  const [pNew, setPNew] = useState('150');

  const [dob, setDob] = useState('1998-05-15');
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));

  const [principal, setPrincipal] = useState('250000');
  const [rate, setRate] = useState('7.5');
  const [tenureYears, setTenureYears] = useState('20');
  const [extraMonthly, setExtraMonthly] = useState('200');
  const [showSchedule, setShowSchedule] = useState(false);

  const [gstAmount, setGstAmount] = useState('1000');
  const [gstRate, setGstRate] = useState('18');
  const [gstMode, setGstMode] = useState<'add' | 'remove'>('add');
  const [gstInterstate, setGstInterstate] = useState(false);

  const [costPrice, setCostPrice] = useState('45');
  const [sellPrice, setSellPrice] = useState('75');
  const [qty, setQty] = useState('100');
  const [expenses, setExpenses] = useState('350');

  const [salaryGross, setSalaryGross] = useState('84000');
  const [salaryPeriod, setSalaryPeriod] = useState<'annual' | 'monthly' | 'hourly'>('annual');
  const [taxPct, setTaxPct] = useState('18');
  const [deductionPct, setDeductionPct] = useState('6');
  const [hoursWeek, setHoursWeek] = useState('40');

  const [origPrice, setOrigPrice] = useState('199');
  const [discPct, setDiscPct] = useState('25');
  const [couponPct, setCouponPct] = useState('10');
  const [salesTaxPct, setSalesTaxPct] = useState('8');

  // BMI
  const [bmiSystem, setBmiSystem] = useState<'metric' | 'imperial'>('metric');
  const [bmiWeightKg, setBmiWeightKg] = useState('70');
  const [bmiHeightCm, setBmiHeightCm] = useState('175');
  const [bmiWeightLb, setBmiWeightLb] = useState('154');
  const [bmiFeet, setBmiFeet] = useState('5');
  const [bmiInches, setBmiInches] = useState('9');

  // Compound & SIP
  const [ciPrincipal, setCiPrincipal] = useState('10000');
  const [ciMonthly, setCiMonthly] = useState('500');
  const [ciRate, setCiRate] = useState('8');
  const [ciYears, setCiYears] = useState('15');
  const [ciFreq, setCiFreq] = useState('12');

  // Simple Interest
  const [siPrincipal, setSiPrincipal] = useState('50000');
  const [siRate, setSiRate] = useState('7.5');
  const [siYears, setSiYears] = useState('5');

  // Tip splitter
  const [billAmt, setBillAmt] = useState('120');
  const [tipPct, setTipPct] = useState('15');
  const [billPeople, setBillPeople] = useState('4');
  const [roundTip, setRoundTip] = useState(false);

  // Date difference
  const [dateA, setDateA] = useState(() => new Date().toISOString().slice(0, 10));
  const [dateB, setDateB] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 90);
    return d.toISOString().slice(0, 10);
  });

  if (slug === 'percentage-calculator') {
    const a = Number(pA) || 0;
    const b = Number(pB) || 0;
    const oldV = Number(pOld) || 0;
    const newV = Number(pNew) || 0;
    const pctOf = (a / 100) * b;
    const whatPct = b !== 0 ? (a / b) * 100 : 0;
    const pctChange = oldV !== 0 ? ((newV - oldV) / Math.abs(oldV)) * 100 : 0;
    const reverse = a !== 0 ? (b * 100) / a : 0;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">What is X% of Y?</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="X (%)" value={pA} onChange={setPA} suffix="%" />
            <Field label="Y" value={pB} onChange={setPB} />
          </div>
          <StatBox label={`${a}% of ${b}`} value={formatNumber(pctOf, 4)} highlight />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">X is what % of Y?</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="X" value={pA} onChange={setPA} />
            <Field label="Y" value={pB} onChange={setPB} />
          </div>
          <StatBox label={`${a} out of ${b}`} value={`${formatNumber(whatPct, 2)}%`} highlight />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Percentage Increase / Decrease</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="From" value={pOld} onChange={setPOld} />
            <Field label="To" value={pNew} onChange={setPNew} />
          </div>
          <StatBox label="Change" value={`${pctChange >= 0 ? '+' : ''}${formatNumber(pctChange, 2)}%`} highlight />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Reverse Percentage</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">If {b} is {a}% of a number, what is 100%?</p>
          <StatBox label="Whole value (100%)" value={formatNumber(reverse, 4)} />
        </div>
      </div>
    );
  }

  if (slug === 'age-calculator') {
    const start = new Date(dob + 'T00:00:00');
    const end = new Date(asOf + 'T00:00:00');
    const valid = !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end >= start;
    let years = 0, months = 0, days = 0, totalDays = 0, nextDays = 0, weekday = '';
    if (valid) {
      years = end.getFullYear() - start.getFullYear();
      months = end.getMonth() - start.getMonth();
      days = end.getDate() - start.getDate();
      if (days < 0) {
        months -= 1;
        const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
        days += prevMonth.getDate();
      }
      if (months < 0) {
        years -= 1;
        months += 12;
      }
      totalDays = Math.floor((end.getTime() - start.getTime()) / 86400000);
      const nextBday = new Date(end.getFullYear(), start.getMonth(), start.getDate());
      if (nextBday < end) nextBday.setFullYear(end.getFullYear() + 1);
      nextDays = Math.ceil((nextBday.getTime() - end.getTime()) / 86400000);
      weekday = start.toLocaleDateString('en-US', { weekday: 'long' });
    }
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Date of Birth" type="date" value={dob} onChange={setDob} />
          <Field label="Calculate Age As Of" type="date" value={asOf} onChange={setAsOf} />
        </div>
        {!valid ? (
          <p className="text-sm text-red-600 dark:text-red-400">Ensure the target date is on or after your date of birth.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatBox label="Exact Age" value={`${years}y ${months}m ${days}d`} highlight />
            <StatBox label="Total Days" value={formatNumber(totalDays, 0)} />
            <StatBox label="Total Weeks" value={formatNumber(Math.floor(totalDays / 7), 0)} />
            <StatBox label="Next Birthday" value={nextDays === 0 ? 'Today!' : `${nextDays} days`} />
            <StatBox label="Total Months" value={formatNumber(years * 12 + months, 0)} />
            <StatBox label="Total Hours" value={formatNumber(totalDays * 24, 0)} />
            <StatBox label="Born On" value={weekday} />
            <StatBox label="Total Minutes" value={formatNumber(totalDays * 1440, 0)} />
          </div>
        )}
      </div>
    );
  }

  if (slug === 'emi-calculator' || slug === 'loan-calculator') {
    const P = Math.max(0, Number(principal) || 0);
    const annualRate = Math.max(0, Number(rate) || 0);
    const months = Math.max(1, Math.round((Number(tenureYears) || 1) * 12));
    const r = annualRate / 12 / 100;
    const emi = r === 0 ? P / months : (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
    const extra = slug === 'loan-calculator' ? Math.max(0, Number(extraMonthly) || 0) : 0;

    const { schedule, totalInterest, baseInterest, savedMonths, chartData } = useMemo(() => {
      const rows: { month: number; payment: number; principalPaid: number; interest: number; balance: number }[] = [];
      let bal = P;
      let intAcc = 0;
      let m = 0;
      const chart: { year: string; balance: number; baseBalance: number }[] = [];
      let baseBal = P;
      let baseInt = 0;

      while ((bal > 0.01 || baseBal > 0.01) && m < months + 12) {
        m++;
        if (baseBal > 0.01 && m <= months) {
          const bi = baseBal * r;
          const bp = Math.min(baseBal, emi - bi);
          baseBal = Math.max(0, baseBal - bp);
          baseInt += bi;
        }
        if (bal > 0.01) {
          const interest = bal * r;
          const totalPay = Math.min(bal + interest, emi + extra);
          const principalPaid = totalPay - interest;
          bal = Math.max(0, bal - principalPaid);
          intAcc += interest;
          rows.push({ month: m, payment: totalPay, principalPaid, interest, balance: bal });
        }
        if (m % 12 === 0 || (bal <= 0.01 && baseBal <= 0.01)) {
          chart.push({
            year: `Y${Math.ceil(m / 12)}`,
            balance: Math.round(bal),
            baseBalance: Math.round(baseBal),
          });
        }
        if (bal <= 0.01 && baseBal <= 0.01) break;
      }

      return {
        schedule: rows,
        totalInterest: intAcc,
        baseInterest: baseInt,
        savedMonths: Math.max(0, months - rows.length),
        chartData: chart,
      };
    }, [P, r, months, emi, extra]);

    const pieData = [
      { name: 'Principal', value: Math.round(P) },
      { name: 'Total Interest', value: Math.round(totalInterest) },
    ];

    const exportCsv = () => {
      const header = 'Month,Payment,Principal,Interest,Remaining Balance\n';
      const body = schedule
        .map((row) => `${row.month},${row.payment.toFixed(2)},${row.principalPaid.toFixed(2)},${row.interest.toFixed(2)},${row.balance.toFixed(2)}`)
        .join('\n');
      downloadText(header + body, `${slug}-schedule.csv`, 'text/csv;charset=utf-8');
      onRun?.();
    };

    return (
      <div className="space-y-6">
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${slug === 'loan-calculator' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
          <Field label="Loan Amount" value={principal} onChange={setPrincipal} suffix="$" />
          <Field label="Annual Interest Rate" value={rate} onChange={setRate} suffix="%" />
          <Field label="Tenure (Years)" value={tenureYears} onChange={setTenureYears} suffix="yrs" />
          {slug === 'loan-calculator' && (
            <Field label="Extra Monthly Payment" value={extraMonthly} onChange={setExtraMonthly} suffix="$/mo" />
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatBox label="Monthly Payment (EMI)" value={formatCurrency(emi + extra)} highlight />
          <StatBox label="Total Interest" value={formatCurrency(totalInterest)} />
          <StatBox label="Total Payable" value={formatCurrency(P + totalInterest)} />
          <StatBox
            label={slug === 'loan-calculator' ? 'Interest Saved' : 'Payoff Months'}
            value={slug === 'loan-calculator' ? formatCurrency(Math.max(0, baseInterest - totalInterest)) : `${months} mo`}
          />
        </div>

        {slug === 'loan-calculator' && savedMonths > 0 && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
            Adding {formatCurrency(extra)}/month pays off your loan <strong>{savedMonths} months early</strong> and saves{' '}
            <strong>{formatCurrency(Math.max(0, baseInterest - totalInterest))}</strong> in interest.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 h-[260px]">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Principal vs Interest</h3>
            <ResponsiveContainer width="100%" height="90%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  <Cell fill="#2563EB" />
                  <Cell fill="#7C3AED" />
                </Pie>
                <Tooltip formatter={(val) => formatCurrency(Number(val))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 h-[260px]">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Balance Paydown Over Time</h3>
            <ResponsiveContainer width="100%" height="90%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={56} />
                <Tooltip formatter={(val) => formatCurrency(Number(val))} />
                {slug === 'loan-calculator' && (
                  <Area type="monotone" dataKey="baseBalance" name="Standard" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.15} />
                )}
                <Area type="monotone" dataKey="balance" name="Remaining" stroke="#2563EB" fill="#2563EB" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
          >
            <Download className="w-4 h-4" /> Download Amortization CSV
          </button>
          <button
            type="button"
            onClick={() => setShowSchedule((v) => !v)}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {showSchedule ? 'Hide Schedule' : 'View First 24 Months'}
          </button>
        </div>

        {showSchedule && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 text-left">Month</th>
                  <th className="px-3 py-2 text-right">Payment</th>
                  <th className="px-3 py-2 text-right">Principal</th>
                  <th className="px-3 py-2 text-right">Interest</th>
                  <th className="px-3 py-2 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                {schedule.slice(0, 24).map((row) => (
                  <tr key={row.month}>
                    <td className="px-3 py-2">{row.month}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(row.payment)}</td>
                    <td className="px-3 py-2 text-right text-blue-700 dark:text-blue-400">{formatCurrency(row.principalPaid)}</td>
                    <td className="px-3 py-2 text-right text-violet-700 dark:text-violet-400">{formatCurrency(row.interest)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (slug === 'gst-calculator') {
    const amt = Math.max(0, Number(gstAmount) || 0);
    const slab = Math.max(0, Number(gstRate) || 0);
    const base = gstMode === 'add' ? amt : amt / (1 + slab / 100);
    const tax = gstMode === 'add' ? (amt * slab) / 100 : amt - base;
    const total = base + tax;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setGstMode('add')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${gstMode === 'add' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}>
              Add GST (Exclusive)
            </button>
            <button type="button" onClick={() => setGstMode('remove')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${gstMode === 'remove' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}>
              Remove GST (Inclusive)
            </button>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={gstInterstate} onChange={(e) => setGstInterstate(e.target.checked)} className="rounded" />
            Inter-state (IGST)
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={gstMode === 'add' ? 'Net Amount (before GST)' : 'Gross Amount (including GST)'} value={gstAmount} onChange={setGstAmount} />
          <Field label="GST Rate (%)" value={gstRate} onChange={setGstRate} suffix="%" />
        </div>
        <div className="flex flex-wrap gap-2">
          {['0', '5', '12', '18', '28'].map((slabBtn) => (
            <button
              key={slabBtn}
              type="button"
              onClick={() => setGstRate(slabBtn)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${gstRate === slabBtn ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-500'}`}
            >
              {slabBtn}%
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatBox label="Net Amount" value={formatNumber(base, 2)} />
          <StatBox label="Total GST" value={formatNumber(tax, 2)} highlight />
          <StatBox label={gstInterstate ? `IGST (${slab}%)` : `CGST (${slab / 2}%)`} value={formatNumber(gstInterstate ? tax : tax / 2, 2)} />
          {!gstInterstate ? (
            <StatBox label={`SGST (${slab / 2}%)`} value={formatNumber(tax / 2, 2)} />
          ) : (
            <StatBox label="Gross Total" value={formatNumber(total, 2)} />
          )}
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Final Total Invoice Value</span>
          <span className="text-2xl font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400">{formatNumber(total, 2)}</span>
        </div>
      </div>
    );
  }

  if (slug === 'profit-and-loss-calculator') {
    const cp = Number(costPrice) || 0;
    const sp = Number(sellPrice) || 0;
    const q = Math.max(0, Number(qty) || 0);
    const exp = Math.max(0, Number(expenses) || 0);
    const totalCost = cp * q + exp;
    const totalRev = sp * q;
    const net = totalRev - totalCost;
    const margin = totalRev > 0 ? (net / totalRev) * 100 : 0;
    const markup = totalCost > 0 ? (net / totalCost) * 100 : 0;
    const breakeven = q > 0 ? totalCost / q : 0;

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Cost Price / Unit" value={costPrice} onChange={setCostPrice} suffix="$" />
          <Field label="Selling Price / Unit" value={sellPrice} onChange={setSellPrice} suffix="$" />
          <Field label="Quantity" value={qty} onChange={setQty} />
          <Field label="Extra Costs / Fees" value={expenses} onChange={setExpenses} suffix="$" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatBox label={net >= 0 ? 'Net Profit' : 'Net Loss'} value={formatCurrency(net)} highlight />
          <StatBox label="Gross Margin %" value={`${formatNumber(margin, 2)}%`} />
          <StatBox label="Markup / ROI %" value={`${formatNumber(markup, 2)}%`} />
          <StatBox label="Breakeven Price / Unit" value={formatCurrency(breakeven)} />
          <StatBox label="Total Revenue" value={formatCurrency(totalRev)} />
          <StatBox label="Total Cost" value={formatCurrency(totalCost)} />
        </div>
      </div>
    );
  }

  if (slug === 'salary-calculator') {
    const input = Math.max(0, Number(salaryGross) || 0);
    const hw = Math.max(1, Number(hoursWeek) || 40);
    const annualGross = salaryPeriod === 'annual' ? input : salaryPeriod === 'monthly' ? input * 12 : input * hw * 52;
    const taxAmt = (annualGross * (Number(taxPct) || 0)) / 100;
    const dedAmt = (annualGross * (Number(deductionPct) || 0)) / 100;
    const annualNet = Math.max(0, annualGross - taxAmt - dedAmt);

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Field label="Gross Amount" value={salaryGross} onChange={setSalaryGross} suffix="$" />
          <label className="space-y-1.5">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Pay Period</span>
            <select value={salaryPeriod} onChange={(e) => setSalaryPeriod(e.target.value as 'annual' | 'monthly' | 'hourly')} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm">
              <option value="annual">Annual</option>
              <option value="monthly">Monthly</option>
              <option value="hourly">Hourly</option>
            </select>
          </label>
          <Field label="Income Tax %" value={taxPct} onChange={setTaxPct} suffix="%" />
          <Field label="PF / Deductions %" value={deductionPct} onChange={setDeductionPct} suffix="%" />
          <Field label="Hours / Week" value={hoursWeek} onChange={setHoursWeek} />
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5 text-left">Period</th>
                <th className="px-4 py-2.5 text-right">Gross Pay</th>
                <th className="px-4 py-2.5 text-right">Taxes & Deductions</th>
                <th className="px-4 py-2.5 text-right">Take-Home Pay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
              {[
                { label: 'Annual', div: 1 },
                { label: 'Monthly', div: 12 },
                { label: 'Bi-weekly', div: 26 },
                { label: 'Weekly', div: 52 },
                { label: 'Hourly', div: hw * 52 },
              ].map((row) => (
                <tr key={row.label}>
                  <td className="px-4 py-2.5 font-sans font-medium text-slate-800 dark:text-slate-200">{row.label}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(annualGross / row.div)}</td>
                  <td className="px-4 py-2.5 text-right text-red-600 dark:text-red-400">−{formatCurrency((taxAmt + dedAmt) / row.div)}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-blue-700 dark:text-blue-400">{formatCurrency(annualNet / row.div)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (slug === 'bmi-calculator') {
    let bmi = 0;
    let heightM = 0;
    if (bmiSystem === 'metric') {
      heightM = Math.max(0.5, (Number(bmiHeightCm) || 0) / 100);
      bmi = (Number(bmiWeightKg) || 0) / (heightM * heightM);
    } else {
      const totalIn = (Number(bmiFeet) || 0) * 12 + (Number(bmiInches) || 0);
      heightM = totalIn * 0.0254;
      bmi = totalIn > 0 ? (703 * (Number(bmiWeightLb) || 0)) / (totalIn * totalIn) : 0;
    }
    const category =
      bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obese';
    const minKg = 18.5 * heightM * heightM;
    const maxKg = 24.9 * heightM * heightM;
    const rangeLabel =
      bmiSystem === 'metric'
        ? `${formatNumber(minKg, 1)} – ${formatNumber(maxKg, 1)} kg`
        : `${formatNumber(minKg * 2.20462, 1)} – ${formatNumber(maxKg * 2.20462, 1)} lb`;
    return (
      <div className="space-y-5">
        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button type="button" onClick={() => setBmiSystem('metric')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${bmiSystem === 'metric' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}>Metric (kg / cm)</button>
          <button type="button" onClick={() => setBmiSystem('imperial')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${bmiSystem === 'imperial' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}>Imperial (lb / ft-in)</button>
        </div>
        {bmiSystem === 'metric' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Weight" value={bmiWeightKg} onChange={setBmiWeightKg} suffix="kg" />
            <Field label="Height" value={bmiHeightCm} onChange={setBmiHeightCm} suffix="cm" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Weight" value={bmiWeightLb} onChange={setBmiWeightLb} suffix="lb" />
            <Field label="Height (Feet)" value={bmiFeet} onChange={setBmiFeet} suffix="ft" />
            <Field label="Height (Inches)" value={bmiInches} onChange={setBmiInches} suffix="in" />
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatBox label="Your BMI" value={Number.isFinite(bmi) ? formatNumber(bmi, 1) : '—'} highlight />
          <StatBox label="Category" value={category} />
          <StatBox label="Healthy Weight Range" value={rangeLabel} />
        </div>
        <div className="h-3 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800 relative">
          <div className="w-[18.5%] bg-sky-400" title="Underweight (<18.5)" />
          <div className="w-[26%] bg-emerald-500" title="Normal (18.5–24.9)" />
          <div className="w-[20%] bg-amber-400" title="Overweight (25–29.9)" />
          <div className="flex-1 bg-rose-500" title="Obese (30+)" />
        </div>
      </div>
    );
  }

  if (slug === 'compound-interest-calculator' || slug === 'sip-calculator') {
    const isSip = slug === 'sip-calculator';
    const P = isSip ? 0 : Math.max(0, Number(ciPrincipal) || 0);
    const pmt = Math.max(0, Number(ciMonthly) || 0);
    const rAnnual = Math.max(0, Number(ciRate) || 0) / 100;
    const yrs = Math.max(1, Math.min(60, Math.round(Number(ciYears) || 1)));
    const n = isSip ? 12 : Math.max(1, Number(ciFreq) || 12);

    const chart: { year: string; invested: number; total: number }[] = [];
    let balance = P;
    let contributed = P;
    const monthlyRate = Math.pow(1 + rAnnual / n, n / 12) - 1;
    for (let m = 1; m <= yrs * 12; m++) {
      balance = (balance + pmt) * (1 + monthlyRate);
      contributed += pmt;
      if (m % 12 === 0) {
        chart.push({ year: `Y${m / 12}`, invested: Math.round(contributed), total: Math.round(balance) });
      }
    }
    const returns = Math.max(0, balance - contributed);

    return (
      <div className="space-y-6">
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isSip ? 'lg:grid-cols-3' : 'lg:grid-cols-5'} gap-4`}>
          {!isSip && <Field label="Initial Principal" value={ciPrincipal} onChange={setCiPrincipal} suffix="$" />}
          <Field label={isSip ? 'Monthly SIP Amount' : 'Monthly Contribution'} value={ciMonthly} onChange={setCiMonthly} suffix="/mo" />
          <Field label="Expected Annual Return" value={ciRate} onChange={setCiRate} suffix="%" />
          <Field label="Time Period (Years)" value={ciYears} onChange={setCiYears} suffix="yrs" />
          {!isSip && (
            <label className="space-y-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Compounding</span>
              <select value={ciFreq} onChange={(e) => setCiFreq(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm">
                <option value="12">Monthly (12/yr)</option>
                <option value="4">Quarterly (4/yr)</option>
                <option value="2">Semi-annually (2/yr)</option>
                <option value="1">Annually (1/yr)</option>
              </select>
            </label>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatBox label="Total Invested" value={formatCurrency(contributed)} />
          <StatBox label="Estimated Returns" value={formatCurrency(returns)} />
          <StatBox label="Future Value" value={formatCurrency(balance)} highlight />
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 h-[280px]">
          <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Invested Capital vs Growth</h3>
          <ResponsiveContainer width="100%" height="90%">
            <AreaChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
              <XAxis dataKey="year" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} width={64} />
              <Tooltip formatter={(val) => formatCurrency(Number(val))} />
              <Area type="monotone" dataKey="total" name="Total Value" stroke="#2563EB" fill="#2563EB" fillOpacity={0.2} />
              <Area type="monotone" dataKey="invested" name="Invested" stroke="#7C3AED" fill="#7C3AED" fillOpacity={0.2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (slug === 'simple-interest-calculator') {
    const P = Math.max(0, Number(siPrincipal) || 0);
    const R = Math.max(0, Number(siRate) || 0);
    const T = Math.max(0, Number(siYears) || 0);
    const interest = (P * R * T) / 100;
    const total = P + interest;
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Principal Amount" value={siPrincipal} onChange={setSiPrincipal} suffix="$" />
          <Field label="Annual Rate" value={siRate} onChange={setSiRate} suffix="%" />
          <Field label="Time Period (Years)" value={siYears} onChange={setSiYears} suffix="yrs" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatBox label="Principal" value={formatCurrency(P)} />
          <StatBox label="Simple Interest" value={formatCurrency(interest)} />
          <StatBox label="Total Maturity Value" value={formatCurrency(total)} highlight />
        </div>
      </div>
    );
  }

  if (slug === 'tip-bill-splitter') {
    const bill = Math.max(0, Number(billAmt) || 0);
    const tip = (bill * Math.max(0, Number(tipPct) || 0)) / 100;
    const people = Math.max(1, Math.round(Number(billPeople) || 1));
    const rawTotal = bill + tip;
    const finalTotal = roundTip ? Math.ceil(rawTotal) : rawTotal;
    const perPerson = finalTotal / people;
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Bill Amount" value={billAmt} onChange={setBillAmt} suffix="$" />
          <Field label="Tip Percentage" value={tipPct} onChange={setTipPct} suffix="%" />
          <Field label="Number of People" value={billPeople} onChange={setBillPeople} />
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {['10', '12', '15', '18', '20', '25'].map((t) => (
            <button key={t} type="button" onClick={() => setTipPct(t)} className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${tipPct === t ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
              {t}%
            </button>
          ))}
          <label className="ml-2 inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={roundTip} onChange={(e) => setRoundTip(e.target.checked)} className="rounded" />
            Round up total
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatBox label="Tip Amount" value={formatCurrency(finalTotal - bill)} />
          <StatBox label="Total Bill" value={formatCurrency(finalTotal)} />
          <StatBox label="Per Person" value={formatCurrency(perPerson)} highlight />
        </div>
      </div>
    );
  }

  if (slug === 'date-difference-calculator') {
    const start = new Date(dateA + 'T00:00:00');
    const end = new Date(dateB + 'T00:00:00');
    const valid = !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime());
    let totalDays = 0;
    let weekdays = 0;
    if (valid) {
      const s = start <= end ? start : end;
      const e = start <= end ? end : start;
      totalDays = Math.round((e.getTime() - s.getTime()) / 86400000);
      if (totalDays <= 50000) {
        const cur = new Date(s);
        while (cur < e) {
          const dow = cur.getDay();
          if (dow !== 0 && dow !== 6) weekdays++;
          cur.setDate(cur.getDate() + 1);
        }
      }
    }
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Start Date" type="date" value={dateA} onChange={setDateA} />
          <Field label="End Date" type="date" value={dateB} onChange={setDateB} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatBox label="Total Calendar Days" value={formatNumber(totalDays, 0)} highlight />
          <StatBox label="Business Weekdays" value={totalDays <= 50000 ? formatNumber(weekdays, 0) : '—'} />
          <StatBox label="Weeks" value={formatNumber(totalDays / 7, 1)} />
          <StatBox label="Approx. Months" value={formatNumber(totalDays / 30.4375, 1)} />
        </div>
      </div>
    );
  }

  // Discount calculator
  const orig = Math.max(0, Number(origPrice) || 0);
  const d1 = Math.min(100, Math.max(0, Number(discPct) || 0));
  const d2 = Math.min(100, Math.max(0, Number(couponPct) || 0));
  const st = Math.max(0, Number(salesTaxPct) || 0);
  const afterD1 = orig * (1 - d1 / 100);
  const afterD2 = afterD1 * (1 - d2 / 100);
  const savings = orig - afterD2;
  const taxAdd = (afterD2 * st) / 100;
  const finalPrice = afterD2 + taxAdd;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Field label="Original Price" value={origPrice} onChange={setOrigPrice} suffix="$" />
        <Field label="Discount %" value={discPct} onChange={setDiscPct} suffix="%" />
        <Field label="Extra Coupon %" value={couponPct} onChange={setCouponPct} suffix="%" />
        <Field label="Sales Tax %" value={salesTaxPct} onChange={setSalesTaxPct} suffix="%" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatBox label="Final Price" value={formatCurrency(finalPrice)} highlight />
        <StatBox label="Total Saved" value={formatCurrency(savings)} />
        <StatBox label="Effective Discount" value={`${orig > 0 ? formatNumber((savings / orig) * 100, 1) : 0}%`} />
        <StatBox label="Sales Tax Added" value={formatCurrency(taxAdd)} />
      </div>
    </div>
  );
};
