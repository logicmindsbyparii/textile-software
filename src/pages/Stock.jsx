import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Boxes,
  CalendarDays,
  CalendarRange,
  FileDown,
  FileSpreadsheet,
  Layers,
  PackageCheck,
  Ruler,
  Sun,
  Truck,
} from 'lucide-react';
import { useStore } from '../store';
import { formatDateDisplay, formatMonthLabel, getCurrentMonth, isDateInFilter } from '../utils/dateUtils';
import { formatQty } from '../utils/formatters';
import { exportTableToExcel } from '../utils/exportExcel';
import { exportTableToPdf } from '../utils/exportPdf';
import Button from '../components/Button';
import Card from '../components/Card';
import HelpButton from '../components/HelpButton';
import Input from '../components/Input';
import PeriodFilter from '../components/PeriodFilter';
import StatTile from '../components/StatTile';
import Table from '../components/Table';
import Tabs from '../components/Tabs';

const PERIODS = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'year', label: 'This Year' },
  { id: 'range', label: 'Date Range' },
];

const HELP = {
  total: [
    '1. Big cards show total meters Made, Dispatched and Available, plus Today, This Month and This Year production.',
    '2. Use the period buttons to filter the quality-wise and machine-wise tables.',
    '3. Choose a month to see day-by-day production.',
    '4. Every table has Download PDF and Download Excel buttons.',
  ],
  taka: [
    '1. Taka Stock is cloth stock in meters for each cloth quality.',
    '2. Available = Made (from Karigar entries) minus Dispatched (delivered to customers).',
    '3. Red number means more was dispatched than made. Please check entries.',
  ],
  saree: [
    '1. Saree Stock is counted in pieces for each Design No and Quality.',
    '2. It is fully separate from cloth meters.',
    '3. Available = Made Pieces minus Dispatched Pieces.',
  ],
};

const m = (v) => `${formatQty(v)} m`;
const pcs = (v) => `${formatQty(v)} pcs`;

function ExportButtons({ title, subtitle, columns, rows, filename }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="soft"
        icon={FileDown}
        disabled={rows.length === 0}
        onClick={() => exportTableToPdf({ title, subtitle, columns, rows, filename: `${filename}.pdf` })}
      >
        Download PDF
      </Button>
      <Button
        variant="success"
        icon={FileSpreadsheet}
        disabled={rows.length === 0}
        onClick={() => exportTableToExcel({ sheetName: title, columns, rows, filename: `${filename}.xlsx` })}
      >
        Download Excel
      </Button>
    </div>
  );
}

export default function Stock() {
  const { state, selectors, computed } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const readTab = (t) => (t === 'taka' || t === 'saree' ? t : 'total');
  const [activeTab, setActiveTab] = useState(readTab(searchParams.get('tab')));

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t) setActiveTab(readTab(t));
  }, [searchParams]);

  const [period, setPeriod] = useState('month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dayMonth, setDayMonth] = useState(getCurrentMonth());

  const cloth = computed.clothStock;
  const saree = computed.sareeStock;
  const prod = useMemo(() => selectors.selectProductionSummary(state), [state, selectors]);

  const periodLabel =
    period === 'range'
      ? `From ${fromDate ? formatDateDisplay(fromDate) : 'Start'} to ${toDate ? formatDateDisplay(toDate) : 'Today'}`
      : PERIODS.find((p) => p.id === period)?.label || 'All';

  const qualityRows = useMemo(
    () => selectors.selectQualityProduction(state, period, fromDate, toDate),
    [state, selectors, period, fromDate, toDate]
  );
  const dayRows = useMemo(() => selectors.selectDayWiseMeters(state, dayMonth), [state, selectors, dayMonth]);
  const machineRows = useMemo(
    () =>
      selectors
        .selectMachineProduction(state, period, fromDate, toDate)
        .sort((a, b) => String(a.machineNo).localeCompare(String(b.machineNo), undefined, { numeric: true })),
    [state, selectors, period, fromDate, toDate]
  );
  const noMachineMeter = useMemo(
    () =>
      (state.karigarEntries || [])
        .filter((e) => !e.machineId && isDateInFilter(e.date, period, fromDate, toDate))
        .reduce((s, e) => s + Number(e.meter || 0), 0),
    [state.karigarEntries, period, fromDate, toDate]
  );

  const qualityColumns = [
    { key: 'quality', label: 'Cloth Quality' },
    { key: 'periodMeter', label: `Made (${periodLabel})`, align: 'right', render: (r) => m(r.periodMeter), pdfValue: (r) => m(r.periodMeter), excelValue: (r) => r.periodMeter },
    { key: 'madeMeter', label: 'Total Made', align: 'right', render: (r) => m(r.madeMeter), pdfValue: (r) => m(r.madeMeter), excelValue: (r) => r.madeMeter },
    { key: 'dispatchedMeter', label: 'Dispatched', align: 'right', render: (r) => m(r.dispatchedMeter), pdfValue: (r) => m(r.dispatchedMeter), excelValue: (r) => r.dispatchedMeter },
    {
      key: 'availableMeter',
      label: 'Available',
      align: 'right',
      render: (r) => <span className={`font-extrabold ${r.availableMeter < 0 ? 'text-danger' : 'text-primary'}`}>{m(r.availableMeter)}</span>,
      pdfValue: (r) => m(r.availableMeter),
      excelValue: (r) => r.availableMeter,
    },
  ];

  const dayColumns = [
    { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date), pdfValue: (r) => formatDateDisplay(r.date), excelValue: (r) => formatDateDisplay(r.date) },
    { key: 'entries', label: 'Cloth Entries', align: 'right' },
    { key: 'meter', label: 'Cloth Meter', align: 'right', render: (r) => <span className="font-extrabold">{m(r.meter)}</span>, pdfValue: (r) => m(r.meter), excelValue: (r) => r.meter },
    { key: 'pieces', label: 'Saree Pieces', align: 'right', render: (r) => pcs(r.pieces), pdfValue: (r) => pcs(r.pieces), excelValue: (r) => r.pieces },
  ];

  const machineColumns = [
    { key: 'machineNo', label: 'Machine No', render: (r) => <span className="font-bold">{r.machineNo}</span>, pdfValue: (r) => r.machineNo },
    { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status' },
    { key: 'meter', label: 'Cloth Meter', align: 'right', render: (r) => <span className="font-extrabold">{m(r.meter)}</span>, pdfValue: (r) => m(r.meter), excelValue: (r) => r.meter },
    { key: 'pieces', label: 'Saree Pieces', align: 'right', render: (r) => pcs(r.pieces), pdfValue: (r) => pcs(r.pieces), excelValue: (r) => r.pieces },
  ];

  const takaColumns = [
    { key: 'quality', label: 'Cloth Quality' },
    { key: 'madeMeter', label: 'Made', align: 'right', render: (r) => m(r.madeMeter), pdfValue: (r) => m(r.madeMeter), excelValue: (r) => r.madeMeter },
    { key: 'dispatchedMeter', label: 'Dispatched', align: 'right', render: (r) => m(r.dispatchedMeter), pdfValue: (r) => m(r.dispatchedMeter), excelValue: (r) => r.dispatchedMeter },
    {
      key: 'availableMeter',
      label: 'Available',
      align: 'right',
      render: (r) => <span className={`font-extrabold ${r.availableMeter < 0 ? 'text-danger' : 'text-primary'}`}>{m(r.availableMeter)}</span>,
      pdfValue: (r) => m(r.availableMeter),
      excelValue: (r) => r.availableMeter,
    },
  ];

  const sareeColumns = [
    { key: 'designNo', label: 'Design No', render: (r) => <span className="font-bold">{r.designNo}</span>, pdfValue: (r) => r.designNo },
    { key: 'quality', label: 'Saree Quality' },
    { key: 'madePieces', label: 'Made Pieces', align: 'right', render: (r) => pcs(r.madePieces), pdfValue: (r) => pcs(r.madePieces), excelValue: (r) => r.madePieces },
    { key: 'dispatchedPieces', label: 'Dispatched Pieces', align: 'right', render: (r) => pcs(r.dispatchedPieces), pdfValue: (r) => pcs(r.dispatchedPieces), excelValue: (r) => r.dispatchedPieces },
    {
      key: 'availablePieces',
      label: 'Available Pieces',
      align: 'right',
      render: (r) => <span className={`font-extrabold ${r.availablePieces < 0 ? 'text-danger' : 'text-primary'}`}>{pcs(r.availablePieces)}</span>,
      pdfValue: (r) => pcs(r.availablePieces),
      excelValue: (r) => r.availablePieces,
    },
  ];

  const dayTotal = dayRows.reduce((s, r) => s + r.meter, 0);
  const dayPieces = dayRows.reduce((s, r) => s + r.pieces, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">Stock</h1>
          <p className="text-base font-medium text-text-muted mt-1">
            Cloth meters and saree pieces made, dispatched and available. All numbers are automatic.
          </p>
        </div>
        <HelpButton title="Stock Page Help" lines={HELP[activeTab]} />
      </div>

      <Tabs
        tabs={[
          { id: 'total', label: 'Total Meter', icon: Ruler },
          { id: 'taka', label: 'Taka Stock', icon: Boxes, badge: m(cloth.totalAvailableMeter) },
          { id: 'saree', label: 'Saree Stock', icon: Layers, badge: pcs(saree.totalAvailablePieces) },
        ]}
        activeTab={activeTab}
        onChange={(tab) => {
          setActiveTab(tab);
          setSearchParams({ tab });
        }}
      />

      {activeTab === 'total' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatTile label="Made" value={m(cloth.totalMadeMeter)} subtext="All cloth made till today" icon={Ruler} tone="primary" />
            <StatTile label="Dispatched" value={m(cloth.totalDispatchedMeter)} subtext="Sent to customers" icon={Truck} tone="info" />
            <StatTile
              label="Available"
              value={m(cloth.totalAvailableMeter)}
              subtext="Ready in factory"
              icon={PackageCheck}
              tone={cloth.totalAvailableMeter < 0 ? 'danger' : 'success'}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatTile label="Today's Production" value={m(prod.todayMeter)} subtext={`Saree: ${pcs(prod.todayPieces)}`} icon={Sun} />
            <StatTile label="This Month" value={m(prod.monthMeter)} subtext={`Saree: ${pcs(prod.monthPieces)}`} icon={CalendarDays} />
            <StatTile label="This Year" value={m(prod.yearMeter)} subtext={`Saree: ${pcs(prod.yearPieces)}`} icon={CalendarRange} />
          </div>

          <div className="flex flex-wrap items-end gap-3 bg-surface p-4 rounded-card border border-border shadow-soft">
            <PeriodFilter
              value={period}
              onChange={setPeriod}
              options={PERIODS}
              fromDate={fromDate}
              toDate={toDate}
              onFromChange={setFromDate}
              onToChange={setToDate}
            />
          </div>

          <Card
            title="Quality-wise Production"
            subtitle={`Made in period: ${periodLabel}. Stock columns are for all time.`}
            rightAction={
              <ExportButtons
                title="Quality-wise Production"
                subtitle={periodLabel}
                columns={qualityColumns}
                rows={qualityRows}
                filename="quality-wise-production"
              />
            }
          >
            <Table columns={qualityColumns} data={qualityRows} emptyMessage="No cloth qualities yet." />
          </Card>

          <Card
            title="Day-wise Production"
            subtitle={formatMonthLabel(dayMonth)}
            rightAction={
              <ExportButtons
                title="Day-wise Production"
                subtitle={formatMonthLabel(dayMonth)}
                columns={dayColumns}
                rows={dayRows}
                filename={`day-wise-production-${dayMonth}`}
              />
            }
          >
            <div className="max-w-xs mb-4">
              <Input label="Choose Month" type="month" value={dayMonth} onChange={(e) => setDayMonth(e.target.value)} />
            </div>
            <Table
              columns={dayColumns}
              data={dayRows}
              emptyMessage="No production entered in this month."
              footerRow={
                dayRows.length > 0 ? (
                  <tr>
                    <td colSpan={2} className="px-4 py-3.5 text-right">
                      Month Total:
                    </td>
                    <td className="px-4 py-3.5 text-right text-primary">{m(dayTotal)}</td>
                    <td className="px-4 py-3.5 text-right">{pcs(dayPieces)}</td>
                  </tr>
                ) : null
              }
            />
          </Card>

          <Card
            title="Machine-wise Production"
            subtitle={`Period: ${periodLabel}${noMachineMeter > 0 ? ` • ${m(noMachineMeter)} entered without a machine` : ''}`}
            rightAction={
              <ExportButtons
                title="Machine-wise Production"
                subtitle={periodLabel}
                columns={machineColumns}
                rows={machineRows}
                filename="machine-wise-production"
              />
            }
          >
            <Table
              columns={machineColumns}
              data={machineRows}
              emptyMessage="No machines added yet. Admin can add them in Karigar Work > Machines."
            />
          </Card>
        </div>
      )}

      {activeTab === 'taka' && (
        <div className="space-y-6">
          <Card title="Taka Stock by Cloth Quality" subtitle="Made (from Karigar entries) minus Dispatched (delivered to customers)">
            {cloth.rows.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-lg font-bold text-text-main">No cloth qualities tracked yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {cloth.rows.map((item) => (
                  <div key={item.quality} className="bg-bg border-2 border-border rounded-card p-5 flex flex-col gap-2">
                    <div className="text-lg font-extrabold text-text-main">{item.quality}</div>
                    <div className={`text-3xl font-extrabold mt-1 ${item.availableMeter < 0 ? 'text-danger' : 'text-primary'}`}>
                      {m(item.availableMeter)}
                    </div>
                    <div className="text-sm font-semibold text-text-muted">Available (meter)</div>
                    <div className="pt-3 mt-1 border-t border-border flex justify-between gap-2 text-sm font-semibold text-text-muted">
                      <span>Made: {m(item.madeMeter)}</span>
                      <span>Dispatched: {m(item.dispatchedMeter)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card
            title="Taka Stock Table"
            rightAction={
              <ExportButtons title="Taka Stock" subtitle="Live cloth stock" columns={takaColumns} rows={cloth.rows} filename="taka-stock" />
            }
          >
            <Table
              columns={takaColumns}
              data={cloth.rows}
              emptyMessage="No cloth stock yet."
              footerRow={
                cloth.rows.length > 0 ? (
                  <tr>
                    <td className="px-4 py-3.5">Total</td>
                    <td className="px-4 py-3.5 text-right">{m(cloth.totalMadeMeter)}</td>
                    <td className="px-4 py-3.5 text-right">{m(cloth.totalDispatchedMeter)}</td>
                    <td className="px-4 py-3.5 text-right text-primary">{m(cloth.totalAvailableMeter)}</td>
                  </tr>
                ) : null
              }
            />
          </Card>
        </div>
      )}

      {activeTab === 'saree' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatTile label="Made Pieces" value={pcs(saree.totalMadePieces)} icon={Layers} tone="primary" />
            <StatTile label="Dispatched Pieces" value={pcs(saree.totalDispatchedPieces)} icon={Truck} tone="info" />
            <StatTile label="Available Pieces" value={pcs(saree.totalAvailablePieces)} icon={PackageCheck} tone="success" />
          </div>
          <Card
            title="Saree Stock by Design No and Quality"
            subtitle="Counted in pieces. Never mixed with cloth meters."
            rightAction={
              <ExportButtons title="Saree Stock" subtitle="Live saree stock" columns={sareeColumns} rows={saree.rows} filename="saree-stock" />
            }
          >
            <Table
              columns={sareeColumns}
              data={saree.rows}
              emptyMessage="No saree pieces entered yet. Use Karigar Work > Enter Meter > Saree (Pieces)."
            />
          </Card>
        </div>
      )}
    </div>
  );
}
