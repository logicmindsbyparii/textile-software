import React, { useMemo, useState } from 'react';
import { Eye, FileDown, FileSpreadsheet, Printer, RotateCcw } from 'lucide-react';
import { useStore } from '../store';
import { exportTableToExcel } from '../utils/exportExcel';
import { exportTableToPdf } from '../utils/exportPdf';
import Button from '../components/Button';
import Card from '../components/Card';
import DateBox from '../components/DateBox';
import HelpButton from '../components/HelpButton';
import PrintHeader from '../components/PrintHeader';
import Table from '../components/Table';
import { REPORT_GROUPS, buildReports } from './reports/reportDefinitions';

export default function Reports() {
  const { state } = useStore();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [group, setGroup] = useState('all');
  const [previewKey, setPreviewKey] = useState('karigarMeter');

  const reports = useMemo(() => buildReports(state, { fromDate, toDate }), [state, fromDate, toDate]);
  const active = reports.find((r) => r.key === previewKey) || reports[0];
  const shown = reports.filter((r) => group === 'all' || r.group === group);

  const pdf = (rep) =>
    exportTableToPdf({ title: rep.title, subtitle: rep.subtitle, columns: rep.columns, rows: rep.rows, summaryLines: rep.summary || [], filename: `${rep.key}.pdf` });
  const excel = (rep) => exportTableToExcel({ sheetName: rep.title, columns: rep.columns, rows: rep.rows, filename: `${rep.key}.xlsx` });
  const print = (rep) => {
    setPreviewKey(rep.key);
    setTimeout(() => window.print(), 150);
  };
  const preview = (rep) => {
    setPreviewKey(rep.key);
    setTimeout(() => document.getElementById('report-preview')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-text-main">Reports</h1>
          <p className="text-sm font-medium text-text-muted mt-0.5">PDF, Excel or Print, made from your real saved entries</p>
        </div>
        <HelpButton
          title="Reports Page Help"
          lines={[
            '1. Pick From and To dates if you want only some days. Stock and pending collection reports are always live.',
            '2. Tap a group (like Money) to see only those reports.',
            '3. Tap PDF, Excel or Print on any report card. Tap Preview to read it below.',
          ]}
        />
      </div>

      <Card className="no-print" title="Date Filter (Optional)" subtitle="Applies to dated reports">
        <div className="flex flex-wrap items-end gap-3">
          <DateBox label="From Date" className="w-full sm:w-auto sm:min-w-[190px]" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <DateBox label="To Date" className="w-full sm:w-auto sm:min-w-[190px]" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          {(fromDate || toDate) && (
            <div className="pb-5">
              <Button
                variant="secondary"
                icon={RotateCcw}
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                }}
              >
                Clear Dates
              </Button>
            </div>
          )}
        </div>
      </Card>

      <div className="no-print flex flex-wrap gap-1.5 bg-surface p-2.5 rounded-card border border-border shadow-soft">
        {['all', ...REPORT_GROUPS].map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroup(g)}
            aria-pressed={group === g}
            className={`min-h-[32px] px-3 rounded border text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
              group === g ? 'bg-primary text-surface border-primary' : 'bg-bg text-text-main border-border hover:border-primary'
            }`}
          >
            {g === 'all' ? `All (${reports.length})` : g}
          </button>
        ))}
      </div>

      {REPORT_GROUPS.filter((g) => shown.some((r) => r.group === g)).map((g) => (
        <section key={g} className="no-print space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-text-main">{g}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {shown
              .filter((r) => r.group === g)
              .map((rep) => {
                const Icon = rep.icon;
                const selected = rep.key === active.key;
                return (
                  <div
                    key={rep.key}
                    className={`bg-surface border-2 rounded-card shadow-soft p-3 flex flex-col justify-between gap-2.5 ${selected ? 'border-primary' : 'border-border'}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded bg-primary-light text-primary flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-extrabold text-text-main">{rep.title}</h3>
                        <p className="text-xs font-medium text-text-muted">
                          {rep.rows.length} {rep.rows.length === 1 ? "row" : "rows"} • {rep.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button size="sm" variant="primary" icon={FileDown} disabled={!rep.rows.length} onClick={() => pdf(rep)}>
                        PDF
                      </Button>
                      <Button size="sm" variant="success" icon={FileSpreadsheet} disabled={!rep.rows.length} onClick={() => excel(rep)}>
                        Excel
                      </Button>
                      <Button size="sm" variant="secondary" icon={Printer} disabled={!rep.rows.length} onClick={() => print(rep)}>
                        Print
                      </Button>
                      <Button size="sm" variant="soft" icon={Eye} onClick={() => preview(rep)}>
                        Preview
                      </Button>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      ))}

      <div id="report-preview" className="print-container">
        <PrintHeader title={active.title} subtitle={active.subtitle} />
        <Card title={`Preview: ${active.title}`} subtitle={active.subtitle}>
          <Table columns={active.columns} data={active.rows} emptyMessage="No saved entries found for this report." />
          {active.summary && active.rows.length > 0 && (
            <div className="mt-3 space-y-1">
              {active.summary.map((line) => (
                <p key={line} className="text-base font-extrabold text-text-main">
                  {line.replace(/Rs\. /g, '₹')}
                </p>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
