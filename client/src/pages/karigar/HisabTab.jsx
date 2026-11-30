import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  CalendarRange,
  FileSpreadsheet,
  FileText,
  HandCoins,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, formatMonthLabel, getCurrentMonth, getTodayString } from '../../utils/dateUtils';
import { formatQty, formatRupees, formatRupeesPdf } from '../../utils/formatters';
import { exportKarigarHisabPdf, exportTableToPdf } from '../../utils/exportPdf';
import { exportTableToExcel } from '../../utils/exportExcel';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ConfirmDialog from '../../components/ConfirmDialog';
import DateBox from '../../components/DateBox';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import MonthBox from '../../components/MonthBox';
import PrintHeader from '../../components/PrintHeader';
import Select from '../../components/Select';
import StatTile from '../../components/StatTile';
import Table from '../../components/Table';
import { BigSwitch, StatusBadge } from '../../components/PeriodFilter';

export default function HisabTab() {
  const { state, actions, selectors } = useStore();
  const [view, setView] = useState('monthly');
  const [karigarId, setKarigarId] = useState(state.karigars?.[0]?.id || '');
  const [month, setMonth] = useState(getCurrentMonth());
  const [year, setYear] = useState(getTodayString().slice(0, 4));
  const [txModalType, setTxModalType] = useState(null);
  const [txForm, setTxForm] = useState({ date: getTodayString(), amount: '', note: '' });
  const [txError, setTxError] = useState('');
  const [deleteTx, setDeleteTx] = useState(null);

  useEffect(() => {
    if (!karigarId && (state.karigars || []).length > 0) setKarigarId(state.karigars[0].id);
  }, [state.karigars, karigarId]);

  const karigar = (state.karigars || []).find((k) => k.id === karigarId);

  const monthly = useMemo(
    () =>
      karigarId
        ? selectors.selectKarigarHisab(state, karigarId, month)
        : { entries: [], transactions: [], totals: { totalMeter: 0, totalPieces: 0, totalEarning: 0, advanceGiven: 0, paid: 0, balanceToPay: 0 } },
    [state, karigarId, month, selectors]
  );

  const yearly = useMemo(
    () => (karigarId ? selectors.selectKarigarYearly(state, karigarId, year) : null),
    [state, karigarId, year, selectors]
  );

  const yearOptions = useMemo(() => {
    const current = Number(getTodayString().slice(0, 4));
    let first = current;
    [...(state.karigarEntries || []), ...(state.sareeEntries || []), ...(state.karigarTransactions || [])].forEach((e) => {
      const y = Number((e.date || '').slice(0, 4));
      if (y && y < first) first = y;
    });
    const list = [];
    for (let y = current; y >= first; y -= 1) list.push(String(y));
    return list;
  }, [state.karigarEntries, state.sareeEntries, state.karigarTransactions]);

  const handleSaveTx = (e) => {
    e.preventDefault();
    const res = actions.addKarigarTransaction({
      karigarId,
      date: txForm.date,
      type: txModalType,
      amount: txForm.amount,
      note: txForm.note,
    });
    if (!res.ok) {
      setTxError(res.error);
      return;
    }
    setTxModalType(null);
  };

  const openTx = (type) => {
    setTxError('');
    setTxForm({ date: getTodayString(), amount: '', note: '' });
    setTxModalType(type);
  };

  const yearlyColumns = [
    { key: 'month', label: 'Month', render: (r) => formatMonthLabel(r.month), pdfValue: (r) => formatMonthLabel(r.month), excelValue: (r) => (r.id === 'total' ? 'TOTAL' : formatMonthLabel(r.month)) },
    { key: 'meter', label: 'Meter', align: 'right', render: (r) => `${formatQty(r.meter)} m`, pdfValue: (r) => `${formatQty(r.meter)} m`, excelValue: (r) => r.meter },
    { key: 'pieces', label: 'Saree Pieces', align: 'right', render: (r) => `${formatQty(r.pieces)} pcs`, pdfValue: (r) => `${formatQty(r.pieces)} pcs`, excelValue: (r) => r.pieces },
    { key: 'earning', label: 'Earning', align: 'right', render: (r) => formatRupees(r.earning), pdfValue: (r) => formatRupeesPdf(r.earning), excelValue: (r) => r.earning },
    { key: 'advance', label: 'Advance', align: 'right', render: (r) => formatRupees(r.advance), pdfValue: (r) => formatRupeesPdf(r.advance), excelValue: (r) => r.advance },
    { key: 'paid', label: 'Paid', align: 'right', render: (r) => formatRupees(r.paid), pdfValue: (r) => formatRupeesPdf(r.paid), excelValue: (r) => r.paid },
    {
      key: 'balance',
      label: 'Balance',
      align: 'right',
      render: (r) => <span className={`font-extrabold ${r.balance > 0 ? 'text-primary' : ''}`}>{formatRupees(r.balance)}</span>,
      pdfValue: (r) => formatRupeesPdf(r.balance),
      excelValue: (r) => r.balance,
    },
  ];

  const downloadYearlyPdf = () => {
    const t = yearly.totals;
    exportTableToPdf({
      title: `Karigar Yearly Hisab - ${karigar.name}`,
      subtitle: `Year: ${year}  |  Mobile: ${karigar.mobile || '-'}`,
      columns: yearlyColumns,
      rows: yearly.rows,
      summaryLines: [
        `Total Meter: ${formatQty(t.meter)} m    Total Saree Pieces: ${formatQty(t.pieces)} pcs`,
        `Total Earning: ${formatRupeesPdf(t.earning)}    Advance: ${formatRupeesPdf(t.advance)}    Paid: ${formatRupeesPdf(t.paid)}`,
        `Balance to Pay: ${formatRupeesPdf(t.balance)}`,
      ],
      filename: `Yearly-Hisab-${karigar.name.replace(/\s+/g, '-')}-${year}.pdf`,
    });
  };

  const downloadYearlyExcel = () => {
    const t = yearly.totals;
    exportTableToExcel({
      sheetName: `Hisab ${year}`,
      columns: yearlyColumns,
      rows: [...yearly.rows, { ...t, id: 'total', month: '' }],
      filename: `Yearly-Hisab-${karigar.name.replace(/\s+/g, '-')}-${year}.xlsx`,
    });
  };

  const totalsRow = (t) => (
    <tr>
      <td className="px-4 py-3.5">Total</td>
      <td className="px-4 py-3.5 text-right">{formatQty(t.meter)} m</td>
      <td className="px-4 py-3.5 text-right">{formatQty(t.pieces)} pcs</td>
      <td className="px-4 py-3.5 text-right">{formatRupees(t.earning)}</td>
      <td className="px-4 py-3.5 text-right">{formatRupees(t.advance)}</td>
      <td className="px-4 py-3.5 text-right">{formatRupees(t.paid)}</td>
      <td className="px-4 py-3.5 text-right text-primary">{formatRupees(t.balance)}</td>
    </tr>
  );

  return (
    <div className="space-y-4">
      <BigSwitch
        value={view}
        onChange={setView}
        options={[
          { id: 'monthly', label: 'Monthly', sub: 'Day by day account for one month', icon: CalendarDays },
          { id: 'yearly', label: 'Yearly', sub: '12 months summary for one year', icon: CalendarRange },
        ]}
      />

      <div className="print-container">
        <PrintHeader
          title={karigar ? `Karigar ${view === 'monthly' ? 'Monthly' : 'Yearly'} Hisab - ${karigar.name}` : 'Karigar Hisab'}
          subtitle={view === 'monthly' ? formatMonthLabel(month) : `Year ${year}`}
        />

        {view === 'monthly' && (
          <div className="space-y-4">
            <Card
              title="Karigar Hisab (Monthly Account)"
              subtitle="Earning = Meter × saved meter rate + Saree pieces × saved piece rate"
              rightAction={
                karigar && (
                  <div className="no-print flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="soft"
                      icon={FileText}
                      onClick={() =>
                        exportKarigarHisabPdf({
                          karigar,
                          monthLabel: formatMonthLabel(month),
                          entries: monthly.entries,
                          totals: monthly.totals,
                          transactions: monthly.transactions,
                        })
                      }
                    >
                      Download PDF
                    </Button>
                    <Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>
                      Print
                    </Button>
                  </div>
                )
              }
            >
              <div className="no-print grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-end mb-4">
                <Select
                  label="Choose Karigar"
                  className="lg:col-span-2"
                  value={karigarId}
                  onChange={(e) => setKarigarId(e.target.value)}
                  placeholder="Select Karigar..."
                  options={(state.karigars || []).map((k) => ({ value: k.id, label: k.name }))}
                />
                <MonthBox label="Choose Month" value={month} onChange={(e) => setMonth(e.target.value)} />
                <div className="flex flex-col gap-2">
                  <Button variant="accent" icon={HandCoins} fullWidth disabled={!karigarId} onClick={() => openTx('advance')}>
                    Give Advance
                  </Button>
                  <Button variant="success" icon={Banknote} fullWidth disabled={!karigarId} onClick={() => openTx('payment')}>
                    Pay Money
                  </Button>
                </div>
              </div>

              <Table
                columns={[
                  { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                  {
                    key: 'workLabel',
                    label: 'Work',
                    render: (r) => (
                      <span className="flex items-center gap-2 flex-wrap">
                        <StatusBadge text={r.kind === 'saree' ? 'Saree' : 'Cloth'} tone={r.kind === 'saree' ? 'info' : 'success'} />
                        <span>{r.kind === 'saree' ? `${r.designNo} (${r.quality})` : r.quality}</span>
                      </span>
                    ),
                  },
                  {
                    key: 'qty',
                    label: 'Qty',
                    align: 'right',
                    render: (r) => (r.kind === 'saree' ? `${formatQty(r.pieces)} pcs` : `${formatQty(r.meter)} m`),
                  },
                  { key: 'rateSnapshot', label: 'Rate', align: 'right', render: (r) => formatRupees(r.rateSnapshot) },
                  { key: 'earning', label: 'Earning', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.earning)}</span> },
                ]}
                data={monthly.entries}
                emptyMessage="No work entries for this Karigar in the selected month."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                <StatTile label="Total Meter" value={`${formatQty(monthly.totals.totalMeter)} m`} />
                <StatTile label="Saree Pieces" value={`${formatQty(monthly.totals.totalPieces)} pcs`} />
                <StatTile label="Total Earning" value={formatRupees(monthly.totals.totalEarning)} tone="info" />
                <StatTile label="Advance Given" value={formatRupees(monthly.totals.advanceGiven)} tone="accent" />
                <StatTile label="Paid" value={formatRupees(monthly.totals.paid)} tone="success" />
                <StatTile
                  label="Balance to Pay"
                  value={formatRupees(monthly.totals.balanceToPay)}
                  tone={monthly.totals.balanceToPay > 0 ? 'primary' : 'default'}
                />
              </div>
            </Card>

            <Card title="Advance & Payment History" subtitle="Records for the selected month">
              <Table
                columns={[
                  { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                  {
                    key: 'type',
                    label: 'Type',
                    render: (r) => (
                      <StatusBadge text={r.type === 'advance' ? 'Advance Given' : 'Money Paid'} tone={r.type === 'advance' ? 'accent' : 'success'} />
                    ),
                  },
                  { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.amount)}</span> },
                  { key: 'note', label: 'Note', render: (r) => r.note || '-' },
                  {
                    key: 'actions',
                    label: 'Remove',
                    align: 'center',
                    render: (r) => (
                      <Button size="sm" variant="outlineDanger" icon={Trash2} className="no-print" onClick={() => setDeleteTx(r)}>
                        Remove
                      </Button>
                    ),
                  },
                ]}
                data={monthly.transactions}
                emptyMessage="No advances or payments recorded for this month."
              />
            </Card>
          </div>
        )}

        {view === 'yearly' && (
          <Card
            title="Karigar Hisab (Yearly)"
            subtitle="Each month: work done, money given and balance"
            rightAction={
              karigar && yearly && (
                <div className="no-print flex flex-wrap gap-2">
                  <Button variant="soft" icon={FileText} onClick={downloadYearlyPdf}>
                    Download PDF
                  </Button>
                  <Button variant="success" icon={FileSpreadsheet} onClick={downloadYearlyExcel}>
                    Download Excel
                  </Button>
                  <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
                    Print
                  </Button>
                </div>
              )
            }
          >
            <div className="no-print grid grid-cols-1 md:grid-cols-3 gap-4 items-end mb-6">
              <Select
                label="Choose Karigar"
                className="md:col-span-2"
                value={karigarId}
                onChange={(e) => setKarigarId(e.target.value)}
                placeholder="Select Karigar..."
                options={(state.karigars || []).map((k) => ({ value: k.id, label: k.name }))}
              />
              <Select label="Choose Year" value={year} onChange={(e) => setYear(e.target.value)} placeholder="" options={yearOptions} />
            </div>
            {yearly ? (
              <Table columns={yearlyColumns} data={yearly.rows} footerRow={totalsRow(yearly.totals)} />
            ) : (
              <Table columns={yearlyColumns} data={[]} emptyMessage="Please choose a Karigar first." />
            )}
          </Card>
        )}
      </div>

      <Modal
        isOpen={Boolean(txModalType)}
        onClose={() => setTxModalType(null)}
        title={txModalType === 'advance' ? 'Give Advance to Karigar' : 'Pay Money to Karigar'}
        subtitle={karigar?.name}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveTx} className="space-y-4">
          <DateBox label="Date" required value={txForm.date} onChange={(e) => setTxForm({ ...txForm, date: e.target.value })} />
          <Input
            label="Amount (₹)"
            required
            type="number"
            step="0.01"
            min="0"
            value={txForm.amount}
            onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
            placeholder="0"
          />
          <Input
            label="Note"
            value={txForm.note}
            onChange={(e) => setTxForm({ ...txForm, note: e.target.value })}
            placeholder="Optional note (e.g. Weekly cash)"
          />
          {txError && (
            <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{txError}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" icon={X} onClick={() => setTxModalType(null)}>
              Cancel
            </Button>
            <Button type="submit" icon={Save}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTx)}
        onClose={() => setDeleteTx(null)}
        message="Are you sure you want to remove this money record? The Karigar balance will change."
        onConfirm={() => {
          if (deleteTx) actions.deleteKarigarTransaction(deleteTx.id);
        }}
      />
    </div>
  );
}
