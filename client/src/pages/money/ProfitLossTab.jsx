import React, { useMemo, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useStore } from '../../store';
import { formatRupees, formatRupeesPdf } from '../../utils/formatters';
import Card from '../../components/Card';
import ExportBar from '../../components/ExportBar';
import PeriodFilter from '../../components/PeriodFilter';
import PrintHeader from '../../components/PrintHeader';
import { PERIODS } from './DayBookTab';

export const plRows = (pl) => [
  ...pl.income.map((r) => ({ ...r, group: 'Income' })),
  { id: 'ti', group: 'Income', label: 'TOTAL INCOME', amount: pl.totalIncome },
  ...pl.cost.map((r) => ({ ...r, group: 'Cost' })),
  { id: 'tc', group: 'Cost', label: 'TOTAL COST', amount: pl.totalCost },
  { id: 'res', group: pl.result >= 0 ? 'PROFIT' : 'LOSS', label: pl.result >= 0 ? 'PROFIT' : 'LOSS', amount: Math.abs(pl.result) },
];

export const plColumns = [
  { key: 'group', label: 'Type' },
  { key: 'label', label: 'Details' },
  { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatRupees(r.amount), pdfValue: (r) => formatRupeesPdf(r.amount), excelValue: (r) => r.amount },
];

export default function ProfitLossTab() {
  const { state, selectors } = useStore();
  const [period, setPeriod] = useState('month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const pl = useMemo(() => selectors.selectProfitLoss(state, period, fromDate, toDate), [state, selectors, period, fromDate, toDate]);
  const isProfit = pl.result >= 0;
  const periodLabel = PERIODS.find((p) => p.id === period)?.label || '';

  const list = (title, rows, total, tone) => (
    <Card title={title}>
      <div className="divide-y divide-border">
        {rows.map((r) => (
          <div key={r.id} className="flex justify-between gap-3 py-2.5 text-base">
            <span className="font-semibold">{r.label}</span>
            <span className="font-bold whitespace-nowrap">{formatRupees(r.amount)}</span>
          </div>
        ))}
        <div className={`flex justify-between gap-3 pt-3 text-lg font-extrabold ${tone}`}>
          <span>Total</span>
          <span className="whitespace-nowrap">{formatRupees(total)}</span>
        </div>
      </div>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-end justify-between gap-3 bg-surface p-2.5 rounded-card border border-border shadow-soft">
        <div className="flex flex-wrap items-end gap-2.5">
          <PeriodFilter value={period} onChange={setPeriod} options={PERIODS} fromDate={fromDate} toDate={toDate} onFromChange={setFromDate} onToChange={setToDate} />
        </div>
        <ExportBar title="Profit and Loss" subtitle={periodLabel} columns={plColumns} rows={plRows(pl)} filename="profit-loss" />
      </div>

      <div className="print-container space-y-4">
        <PrintHeader title="Profit and Loss" subtitle={periodLabel} />
        <div
          className={`rounded-card border-2 p-3.5 flex items-center justify-between gap-3 ${
            isProfit ? 'border-success bg-surface text-success' : 'border-danger bg-surface text-danger'
          }`}
        >
          <div>
            <div className="text-sm sm:text-base font-extrabold">{isProfit ? 'Profit' : 'Loss'} ({periodLabel})</div>
            <div className="text-xl sm:text-2xl font-extrabold mt-0.5">{formatRupees(Math.abs(pl.result))}</div>
            <div className="text-xs font-semibold text-text-muted mt-0.5">Income − Cost. Salaries are counted as earned from work entries.</div>
          </div>
          {isProfit ? <TrendingUp className="w-8 h-8 flex-shrink-0" /> : <TrendingDown className="w-8 h-8 flex-shrink-0" />}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {list('Income', pl.income, pl.totalIncome, 'text-success')}
          {list('Cost', pl.cost, pl.totalCost, 'text-danger')}
        </div>
      </div>
    </div>
  );
}
