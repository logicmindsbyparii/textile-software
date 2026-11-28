import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowDownCircle, ArrowUpCircle, Edit3, Save, Trash2, X } from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, getTodayString, isDateInFilter } from '../../utils/dateUtils';
import { formatRupees, formatRupeesPdf } from '../../utils/formatters';
import { nextNumber } from '../../utils/numbering';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ConfirmDialog from '../../components/ConfirmDialog';
import DateBox from '../../components/DateBox';
import ExportBar from '../../components/ExportBar';
import Input from '../../components/Input';
import PeriodFilter, { BigSwitch, StatusBadge } from '../../components/PeriodFilter';
import RowActionsMenu from '../../components/RowActionsMenu';
import Select from '../../components/Select';
import Table from '../../components/Table';

const MODES = ['Cash', 'Bank', 'UPI'];

export default function ReceivePayTab({ prefill, onPrefillUsed }) {
  const { state, actions, selectors, showToast } = useStore();
  const partyMap = useMemo(() => new Map((state.parties || []).map((p) => [p.id, p.name])), [state.parties]);

  const emptyForm = (direction = 'in') => ({
    id: null,
    no: '',
    direction,
    date: getTodayString(),
    partyId: '',
    against: direction === 'in' ? 'maal' : 'yarn',
    amount: '',
    mode: 'Cash',
    reference: '',
    remarks: '',
  });
  const [form, setForm] = useState(() => emptyForm());
  const [error, setError] = useState('');
  const [dirFilter, setDirFilter] = useState('all');
  const [period, setPeriod] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (!prefill) return;
    setError('');
    setForm({ ...emptyForm(prefill.direction), partyId: prefill.partyId, against: prefill.against, amount: String(prefill.amount || '') });
    onPrefillUsed?.();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);

  const isIn = form.direction === 'in';
  const collection = useMemo(() => selectors.selectCollection(state, form.against), [state, form.against, selectors]);
  const partyOutstanding = collection.rows.find((r) => r.partyId === form.partyId)?.outstanding;
  const nextNo = form.id
    ? form.no
    : nextNumber(isIn ? 'RC' : 'PM', (state.receipts || []).filter((r) => r.direction === form.direction), 'no');

  const reset = (direction = form.direction) => {
    setForm(emptyForm(direction));
    setError('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    const res = actions.saveReceipt(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    reset();
  };

  const rows = useMemo(
    () =>
      (state.receipts || [])
        .filter((r) => dirFilter === 'all' || r.direction === dirFilter)
        .filter((r) => isDateInFilter(r.date, period, fromDate, toDate))
        .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.no).localeCompare(String(a.no)))
        .map((r) => ({ ...r, partyName: partyMap.get(r.partyId) || 'Unknown' })),
    [state.receipts, dirFilter, period, fromDate, toDate, partyMap]
  );

  const columns = [
    { key: 'no', label: 'No', render: (r) => <span className="font-extrabold">{r.no}</span> },
    { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date), pdfValue: (r) => formatDateDisplay(r.date), excelValue: (r) => formatDateDisplay(r.date) },
    {
      key: 'direction',
      label: 'Type',
      render: (r) => <StatusBadge text={r.direction === 'in' ? 'Money In' : 'Money Out'} tone={r.direction === 'in' ? 'success' : 'danger'} />,
      pdfValue: (r) => (r.direction === 'in' ? 'Money In' : 'Money Out'),
      excelValue: (r) => (r.direction === 'in' ? 'Money In' : 'Money Out'),
    },
    { key: 'partyName', label: 'Party' },
    { key: 'against', label: 'Against', render: (r) => (r.against === 'yarn' ? 'Yarn' : 'Maal'), pdfValue: (r) => (r.against === 'yarn' ? 'Yarn' : 'Maal'), excelValue: (r) => (r.against === 'yarn' ? 'Yarn' : 'Maal') },
    { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.amount)}</span>, pdfValue: (r) => formatRupeesPdf(r.amount), excelValue: (r) => r.amount },
    { key: 'mode', label: 'Mode' },
    { key: 'reference', label: 'Reference / Note', render: (r) => [r.reference, r.remarks].filter(Boolean).join(' • ') || '-', pdfValue: (r) => [r.reference, r.remarks].filter(Boolean).join(' - '), excelValue: (r) => [r.reference, r.remarks].filter(Boolean).join(' - ') },
  ];

  return (
    <div className="space-y-4">
      <Card
        title={form.id ? `Edit ${form.no}` : isIn ? 'Money In (Receipt)' : 'Money Out (Payment)'}
        subtitle={form.id ? 'Change details and tap Update' : `Will be saved as ${nextNo}. It reduces the party's outstanding.`}
        rightAction={
          form.id ? (
            <Button size="sm" variant="secondary" icon={X} onClick={() => reset()}>
              Cancel Edit
            </Button>
          ) : null
        }
      >
        <form onSubmit={handleSave} className="space-y-3">
          {!form.id && (
            <BigSwitch
              value={form.direction}
              onChange={(d) => reset(d)}
              options={[
                { id: 'in', label: 'Money In', sub: 'We receive money from a party', icon: ArrowDownCircle },
                { id: 'out', label: 'Money Out', sub: 'We pay money to a party', icon: ArrowUpCircle },
              ]}
            />
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <DateBox label="Date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <Select
              label="Party"
              required
              value={form.partyId}
              onChange={(e) => setForm({ ...form, partyId: e.target.value })}
              placeholder="Choose party..."
              options={(state.parties || []).map((p) => ({ value: p.id, label: p.name }))}
              helper={
                form.partyId && partyOutstanding !== undefined
                  ? `${form.against === 'maal' ? 'To receive' : 'To pay'}: ${formatRupees(partyOutstanding)}`
                  : undefined
              }
            />
            <Select
              label="Against"
              value={form.against}
              onChange={(e) => setForm({ ...form, against: e.target.value })}
              placeholder=""
              options={[
                { value: 'maal', label: 'Maal (challans, warping, beam bills)' },
                { value: 'yarn', label: 'Yarn (yarn bills)' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input label="Amount (₹)" required type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0" />
            <Select label="Mode" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} placeholder="" options={MODES} />
            <Input label="Reference" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Cheque / UPI / NEFT no (optional)" />
          </div>
          <Input label="Remarks" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional note" />
          {error && (
            <div role="alert" className="p-3 rounded border border-danger bg-bg text-danger text-sm font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <Button type="submit" icon={Save} variant={isIn ? 'success' : 'primary'} className="w-full sm:w-auto sm:min-w-[170px]">
            {form.id ? 'Update' : isIn ? 'Save Money In' : 'Save Money Out'}
          </Button>
        </form>
      </Card>

      <Card
        title="Receipts and Payments"
        rightAction={<ExportBar title="Receipts and Payments" columns={columns} rows={rows} filename="receipts-payments" print={false} />}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 bg-bg p-3 rounded border border-border">
            <PeriodFilter value={period} onChange={setPeriod} fromDate={fromDate} toDate={toDate} onFromChange={setFromDate} onToChange={setToDate} />
            <Select
              label="Type"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[180px]"
              value={dirFilter}
              onChange={(e) => setDirFilter(e.target.value)}
              placeholder=""
              options={[
                { value: 'all', label: 'Money In and Out' },
                { value: 'in', label: 'Money In only' },
                { value: 'out', label: 'Money Out only' },
              ]}
            />
          </div>
          <Table
            columns={[
              ...columns,
              {
                key: 'actions',
                label: 'Actions',
                align: 'center',
                render: (r) =>
                  r.orderId ? (
                    <span className="text-xs font-bold text-text-muted whitespace-nowrap">Order advance (edit in Orders)</span>
                  ) : (
                    <RowActionsMenu
                      ariaLabel={`Actions for ${r.no}`}
                      items={[
                        {
                          label: 'Edit',
                          icon: Edit3,
                          onClick: () => {
                            setError('');
                            setForm({ ...r, amount: String(r.amount) });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          },
                        },
                        {
                          label: 'Remove',
                          icon: Trash2,
                          tone: 'danger',
                          onClick: () => setDeleteTarget(r),
                        },
                      ]}
                    />
                  ),
              },
            ]}
            data={rows}
            emptyMessage="No receipts or payments yet."
          />
        </div>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        message={deleteTarget ? `Remove ${deleteTarget.no}? The party's outstanding will change.` : undefined}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = actions.deleteReceipt(deleteTarget.id);
          if (!res.ok) showToast(res.error, 'danger');
        }}
      />
    </div>
  );
}
