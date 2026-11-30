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
import { warpingTypeLabel } from '../../store/selectors';
import { formatDateDisplay, formatMonthLabel, getCurrentMonth, getTodayString } from '../../utils/dateUtils';
import { formatRupees, formatRupeesPdf } from '../../utils/formatters';
import { exportTableToPdf } from '../../utils/exportPdf';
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

export default function WarpingHisabTab() {
  const { state, actions, selectors } = useStore();
  const people = state.warpingPeople || [];
  const [view, setView] = useState('monthly');
  const [personId, setPersonId] = useState(people[0]?.id || '');
  const [month, setMonth] = useState(getCurrentMonth());
  const [year, setYear] = useState(getTodayString().slice(0, 4));
  const [txType, setTxType] = useState(null);
  const [txForm, setTxForm] = useState({ date: getTodayString(), amount: '', note: '' });
  const [txError, setTxError] = useState('');
  const [deleteTx, setDeleteTx] = useState(null);

  useEffect(() => {
    if (!personId && people.length > 0) setPersonId(people[0].id);
  }, [people, personId]);

  const person = people.find((p) => p.id === personId);
  const period = view === 'monthly' ? month : year;
  const data = useMemo(
    () => (personId ? selectors.selectWarpingHisab(state, personId, period) : null),
    [state, personId, period, selectors]
  );
  const yearly = useMemo(
    () => (personId ? selectors.selectWarpingYearly(state, personId, year) : null),
    [state, personId, year, selectors]
  );

  const yearOptions = useMemo(() => {
    const current = Number(getTodayString().slice(0, 4));
    let first = current;
    [...(state.beamEntries || []), ...(state.warpingTransactions || [])].forEach((e) => {
      const y = Number((e.date || '').slice(0, 4));
      if (y && y < first) first = y;
    });
    const list = [];
    for (let y = current; y >= first; y -= 1) list.push(String(y));
    return list;
  }, [state.beamEntries, state.warpingTransactions]);

  const monthlyColumns = [
    { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date), pdfValue: (r) => formatDateDisplay(r.date), excelValue: (r) => formatDateDisplay(r.date) },
    { key: 'beams', label: 'Beams Done', align: 'right' },
    { key: 'beamNumbers', label: 'Beam Numbers' },
    { key: 'rate', label: 'Rate', align: 'right', render: (r) => formatRupees(r.rate), pdfValue: (r) => formatRupeesPdf(r.rate), excelValue: (r) => r.rate },
    { key: 'earning', label: 'Earning', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.earning)}</span>, pdfValue: (r) => formatRupeesPdf(r.earning), excelValue: (r) => r.earning },
  ];
  const yearlyColumns = [
    { key: 'month', label: 'Month', render: (r) => formatMonthLabel(r.month), pdfValue: (r) => formatMonthLabel(r.month), excelValue: (r) => (r.id === 'total' ? 'TOTAL' : formatMonthLabel(r.month)) },
    { key: 'beams', label: 'Beams Done', align: 'right' },
    { key: 'earning', label: 'Earning', align: 'right', render: (r) => formatRupees(r.earning), pdfValue: (r) => formatRupeesPdf(r.earning), excelValue: (r) => r.earning },
    { key: 'advance', label: 'Advance', align: 'right', render: (r) => formatRupees(r.advance), pdfValue: (r) => formatRupeesPdf(r.advance), excelValue: (r) => r.advance },
    { key: 'paid', label: 'Paid', align: 'right', render: (r) => formatRupees(r.paid), pdfValue: (r) => formatRupeesPdf(r.paid), excelValue: (r) => r.paid },
    { key: 'balance', label: 'Balance', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.balance)}</span>, pdfValue: (r) => formatRupeesPdf(r.balance), excelValue: (r) => r.balance },
  ];

  const periodLabel = view === 'monthly' ? formatMonthLabel(month) : `Year ${year}`;
  const t = data?.totals;
  const fileBase = person ? `Warping-Hisab-${person.name.replace(/\s+/g, '-')}-${period}` : 'Warping-Hisab';

  const downloadPdf = () => {
    exportTableToPdf({
      title: `Warping Hisab - ${person.name}`,
      subtitle: `${warpingTypeLabel(person.type)}  |  ${periodLabel}`,
      columns: view === 'monthly' ? monthlyColumns : yearlyColumns,
      rows: view === 'monthly' ? data.rows : yearly.rows,
      summaryLines: [
        `Total Beams: ${t.totalBeams}    Total Earning: ${formatRupeesPdf(t.totalEarning)}`,
        `Advance: ${formatRupeesPdf(t.advanceGiven)}    Paid: ${formatRupeesPdf(t.paid)}    Balance: ${formatRupeesPdf(t.balanceToPay)}`,
      ],
      filename: `${fileBase}.pdf`,
    });
  };
  const downloadExcel = () => {
    if (view === 'monthly') {
      exportTableToExcel({
        sheetName: 'Warping Hisab',
        columns: monthlyColumns,
        rows: [...data.rows, { id: 'total', date: '', beams: t.totalBeams, beamNumbers: 'TOTAL', rate: '', earning: t.totalEarning }],
        filename: `${fileBase}.xlsx`,
      });
    } else {
      exportTableToExcel({
        sheetName: 'Warping Hisab',
        columns: yearlyColumns,
        rows: [...yearly.rows, { ...yearly.totals, id: 'total', month: '' }],
        filename: `${fileBase}.xlsx`,
      });
    }
  };

  const openTx = (type) => {
    setTxError('');
    setTxForm({ date: getTodayString(), amount: '', note: '' });
    setTxType(type);
  };
  const saveTx = (e) => {
    e.preventDefault();
    const res = actions.addWarpingTransaction({ personId, type: txType, ...txForm });
    if (!res.ok) {
      setTxError(res.error);
      return;
    }
    setTxType(null);
  };

  return (
    <div className="space-y-4">
      <BigSwitch
        value={view}
        onChange={setView}
        options={[
          { id: 'monthly', label: 'Monthly', sub: 'Day by day beams for one month', icon: CalendarDays },
          { id: 'yearly', label: 'Yearly', sub: '12 months summary', icon: CalendarRange },
        ]}
      />

      <div className="print-container">
        <PrintHeader title={person ? `Warping Hisab - ${person.name}` : 'Warping Hisab'} subtitle={periodLabel} />
        <Card
          title="Warping Hisab"
          subtitle="Salary = beams completed × rate per beam saved on each beam"
          rightAction={
            person && data ? (
              <div className="no-print flex flex-wrap gap-1.5">
                <Button size="sm" variant="soft" icon={FileText} onClick={downloadPdf}>
                  PDF
                </Button>
                <Button size="sm" variant="success" icon={FileSpreadsheet} onClick={downloadExcel}>
                  Excel
                </Button>
                <Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>
                  Print
                </Button>
              </div>
            ) : null
          }
        >
          <div className="no-print grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-end mb-4">
            <Select
              label="Choose Person"
              className="lg:col-span-2"
              value={personId}
              onChange={(e) => setPersonId(e.target.value)}
              placeholder="Select person..."
              options={people.map((p) => ({ value: p.id, label: `${p.name} (${warpingTypeLabel(p.type)})` }))}
            />
            {view === 'monthly' ? (
              <MonthBox label="Choose Month" value={month} onChange={(e) => setMonth(e.target.value)} />
            ) : (
              <Select label="Choose Year" value={year} onChange={(e) => setYear(e.target.value)} placeholder="" options={yearOptions} />
            )}
            <div className="flex flex-col gap-2">
              <Button variant="accent" icon={HandCoins} fullWidth disabled={!personId} onClick={() => openTx('advance')}>
                Give Advance
              </Button>
              <Button variant="success" icon={Banknote} fullWidth disabled={!personId} onClick={() => openTx('payment')}>
                Pay Money
              </Button>
            </div>
          </div>

          {!data ? (
            <Table columns={monthlyColumns} data={[]} emptyMessage="Please add warping people first." />
          ) : view === 'monthly' ? (
            <Table columns={monthlyColumns} data={data.rows} emptyMessage="No beams for this person in this month." />
          ) : (
            <Table columns={yearlyColumns} data={yearly.rows} />
          )}

          {t && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-5">
              <StatTile label="Beams Done" value={t.totalBeams} />
              <StatTile label="Total Earning" value={formatRupees(t.totalEarning)} tone="info" />
              <StatTile label="Advance" value={formatRupees(t.advanceGiven)} tone="accent" />
              <StatTile label="Paid" value={formatRupees(t.paid)} tone="success" />
              <StatTile label="Balance to Pay" value={formatRupees(t.balanceToPay)} tone={t.balanceToPay > 0 ? 'primary' : 'default'} />
            </div>
          )}
        </Card>
      </div>

      <Card title="Advance & Payment History" subtitle={`Records for ${periodLabel}`}>
        <Table
          columns={[
            { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
            {
              key: 'type',
              label: 'Type',
              render: (r) => <StatusBadge text={r.type === 'advance' ? 'Advance Given' : 'Money Paid'} tone={r.type === 'advance' ? 'accent' : 'success'} />,
            },
            { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.amount)}</span> },
            { key: 'note', label: 'Note', render: (r) => r.note || '-' },
            {
              key: 'actions',
              label: 'Remove',
              align: 'center',
              render: (r) => (
                <Button size="sm" variant="outlineDanger" icon={Trash2} onClick={() => setDeleteTx(r)}>
                  Remove
                </Button>
              ),
            },
          ]}
          data={data?.transactions || []}
          emptyMessage="No advances or payments recorded for this period."
        />
      </Card>

      <Modal
        isOpen={Boolean(txType)}
        onClose={() => setTxType(null)}
        title={txType === 'advance' ? 'Give Advance' : 'Pay Money'}
        subtitle={person?.name}
        maxWidth="max-w-lg"
      >
        <form onSubmit={saveTx} className="space-y-4">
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
          <Input label="Note" value={txForm.note} onChange={(e) => setTxForm({ ...txForm, note: e.target.value })} placeholder="Optional note" />
          {txError && (
            <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{txError}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" icon={X} onClick={() => setTxType(null)}>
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
        message="Remove this money record? The balance will change."
        onConfirm={() => {
          if (deleteTx) actions.deleteWarpingTransaction(deleteTx.id);
        }}
      />
    </div>
  );
}
