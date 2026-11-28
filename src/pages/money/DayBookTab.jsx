import React, { useMemo, useState } from 'react';
import { useStore } from '../../store';
import { formatDateDisplay } from '../../utils/dateUtils';
import { formatRupees, formatRupeesPdf } from '../../utils/formatters';
import Card from '../../components/Card';
import ExportBar from '../../components/ExportBar';
import PeriodFilter from '../../components/PeriodFilter';
import PrintHeader from '../../components/PrintHeader';
import StatTile from '../../components/StatTile';
import Table from '../../components/Table';

export const PERIODS = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'year', label: 'This Year' },
  { id: 'range', label: 'Date Range' },
];

export const dayBookColumns = [
  { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date), pdfValue: (r) => formatDateDisplay(r.date), excelValue: (r) => formatDateDisplay(r.date) },
  { key: 'details', label: 'Details' },
  { key: 'party', label: 'Party / Person' },
  { key: 'mode', label: 'Mode' },
  { key: 'moneyIn', label: 'Money In', align: 'right', render: (r) => (r.moneyIn ? <span className="font-bold text-success">{formatRupees(r.moneyIn)}</span> : '-'), pdfValue: (r) => (r.moneyIn ? formatRupeesPdf(r.moneyIn) : ''), excelValue: (r) => r.moneyIn || '' },
  { key: 'moneyOut', label: 'Money Out', align: 'right', render: (r) => (r.moneyOut ? <span className="font-bold text-danger">{formatRupees(r.moneyOut)}</span> : '-'), pdfValue: (r) => (r.moneyOut ? formatRupeesPdf(r.moneyOut) : ''), excelValue: (r) => r.moneyOut || '' },
  { key: 'balance', label: 'Balance', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.balance)}</span>, pdfValue: (r) => formatRupeesPdf(r.balance), excelValue: (r) => r.balance },
];

export default function DayBookTab() {
  const { state, selectors } = useStore();
  const [modeFilter, setModeFilter] = useState('all');
  const [period, setPeriod] = useState('month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const book = useMemo(
    () => selectors.selectDayBook(state, { modeFilter, period, fromDate, toDate }),
    [state, selectors, modeFilter, period, fromDate, toDate]
  );
  const title = modeFilter === 'Cash' ? 'Cash Book' : modeFilter === 'Bank' ? 'Bank Book' : 'Day Book';
  const subtitle = PERIODS.find((p) => p.id === period)?.label || '';

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-end gap-2.5 bg-surface p-2.5 rounded-card border border-border shadow-soft">
        <PeriodFilter
          value={modeFilter}
          onChange={setModeFilter}
          options={[
            { id: 'all', label: 'All (Day Book)' },
            { id: 'Cash', label: 'Cash Book' },
            { id: 'Bank', label: 'Bank Book (Bank + UPI)' },
          ]}
        />
      </div>
      <div className="no-print flex flex-wrap items-end gap-2.5 bg-surface p-2.5 rounded-card border border-border shadow-soft">
        <PeriodFilter value={period} onChange={setPeriod} options={PERIODS} fromDate={fromDate} toDate={toDate} onFromChange={setFromDate} onToChange={setToDate} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatTile label="Money In" value={formatRupees(book.totalIn)} tone="success" />
        <StatTile label="Money Out" value={formatRupees(book.totalOut)} tone="danger" />
        <StatTile label="Net for period" value={formatRupees(book.closing)} tone={book.closing >= 0 ? 'primary' : 'danger'} />
      </div>

      <div className="print-container">
        <PrintHeader title={title} subtitle={subtitle} />
        <Card
          title={title}
          subtitle="Built automatically from yarn bill payments, receipts, payments, expenses, salaries and broker commission"
          rightAction={
            <ExportBar
              title={title}
              subtitle={subtitle}
              columns={dayBookColumns}
              rows={book.rows}
              filename={title.toLowerCase().replace(/\s+/g, '-')}
              summaryLines={[`Money In: ${formatRupeesPdf(book.totalIn)}   Money Out: ${formatRupeesPdf(book.totalOut)}   Net: ${formatRupeesPdf(book.closing)}`]}
            />
          }
        >
          <Table columns={dayBookColumns} data={book.rows} emptyMessage="No money movement in this period." />
        </Card>
      </div>
    </div>
  );
}
