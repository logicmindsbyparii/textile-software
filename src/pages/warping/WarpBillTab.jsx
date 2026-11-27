import React, { useCallback, useMemo, useState } from 'react';
import { AlertCircle, CheckSquare, Edit3, FileDown, Printer, Save, Square, Trash2, X } from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, getTodayString } from '../../utils/dateUtils';
import { formatQty, formatRupees, formatRupeesPdf, round2 } from '../../utils/formatters';
import { nextNumber } from '../../utils/numbering';
import { exportBillPdf } from '../../utils/exportPdf';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ConfirmDialog from '../../components/ConfirmDialog';
import DateBox from '../../components/DateBox';
import Input from '../../components/Input';
import PrintSheet from '../../components/PrintSheet';
import Select from '../../components/Select';
import Table from '../../components/Table';

// kind: 'warping' (WB-, warping work done for a party) | 'beam' (BB-, beams supplied to a party)
export default function WarpBillTab({ kind, onPrintingChange }) {
  const { state, currentUser, actions, selectors } = useStore();
  const isWarping = kind === 'warping';
  const prefix = isWarping ? 'WB' : 'BB';
  const billName = isWarping ? 'Warping Bill' : 'Beam Bill';
  const listKey = isWarping ? 'warpingBills' : 'beamBills';

  const defaultRate = isWarping ? String(state.settings?.warpingRatePerMeter || '') : '';
  const emptyForm = () => ({
    id: null,
    billNo: '',
    partyId: '',
    date: getTodayString(),
    fromDate: '',
    toDate: '',
    beamIds: [],
    material: '',
    rate: defaultRate,
    preparedBy: currentUser?.name || '',
    remarks: '',
  });
  const [form, setForm] = useState(emptyForm);
  const [materialTouched, setMaterialTouched] = useState(false);
  const [error, setError] = useState('');
  const [filterParty, setFilterParty] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [sheet, setSheet] = useState(null);

  const bills = useMemo(() => selectors.selectWarpBills(state, kind), [state, kind, selectors]);
  const beamById = useMemo(() => new Map((state.beamEntries || []).map((b) => [b.id, b])), [state.beamEntries]);
  const partyMap = useMemo(() => new Map((state.parties || []).map((p) => [p.id, p])), [state.parties]);

  const available = useMemo(
    () =>
      form.partyId
        ? selectors.selectBillableBeams(state, kind, form.partyId, form.fromDate, form.toDate, form.id)
        : [],
    [state, kind, form.partyId, form.fromDate, form.toDate, form.id, selectors]
  );
  // Keep ticked beams visible even if they fall outside the date range
  const listed = useMemo(() => {
    const ids = new Set(available.map((b) => b.id));
    const extra = form.beamIds.filter((id) => !ids.has(id)).map((id) => beamById.get(id)).filter(Boolean);
    return [...available, ...extra];
  }, [available, form.beamIds, beamById]);

  const ticked = form.beamIds.map((id) => beamById.get(id)).filter(Boolean);
  const totalMeter = round2(ticked.reduce((s, b) => s + Number(b.meter || 0), 0));
  const amount = round2(totalMeter * Number(form.rate || 0));
  const autoMaterial = Array.from(new Set(ticked.map((b) => b.material).filter(Boolean))).join(', ');
  const material = materialTouched ? form.material : autoMaterial;

  const toggleBeam = (id) =>
    setForm((f) => ({ ...f, beamIds: f.beamIds.includes(id) ? f.beamIds.filter((x) => x !== id) : [...f.beamIds, id] }));
  const allTicked = listed.length > 0 && listed.every((b) => form.beamIds.includes(b.id));

  const reset = () => {
    setForm(emptyForm());
    setMaterialTouched(false);
    setError('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    const res = actions.saveWarpBill(kind, { ...form, material });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    reset();
  };

  const edit = (bill) => {
    setError('');
    setForm({
      id: bill.id,
      billNo: bill.billNo,
      partyId: bill.partyId,
      date: bill.date,
      fromDate: '',
      toDate: '',
      beamIds: [...(bill.beamIds || [])],
      material: bill.material || '',
      rate: String(bill.rate ?? ''),
      preparedBy: bill.preparedBy || '',
      remarks: bill.remarks || '',
    });
    setMaterialTouched(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const billDetails = (bill) => [
    ['Bill No', bill.billNo],
    ['Date', formatDateDisplay(bill.date)],
    ['Party Name', bill.party?.name || '-'],
    ['GST Number', bill.party?.gst || 'Not Provided'],
    ['Material', bill.material || '-'],
    ['Beam Numbers', bill.beamNumbers || '-'],
    ['Total Meter', `${formatQty(bill.totalMeter)} m`],
    ['Rate per Meter', formatRupeesPdf(bill.rate)],
    ['Amount', formatRupeesPdf(bill.amount)],
    ...(isWarping ? [['Prepared By', bill.preparedBy || '-']] : []),
    ['Remarks', bill.remarks || '-'],
  ];
  const itemHead = ['Beam No', 'Date', 'Material', 'Meter'];
  const itemRows = (bill) => bill.beams.map((b) => [b.beamNo, formatDateDisplay(b.date), b.material, `${formatQty(b.meter)} m`]);

  const printBill = (bill) => {
    onPrintingChange?.(true);
    setSheet({
      title: billName,
      subtitle: `Bill No: ${bill.billNo}`,
      details: billDetails(bill).map(([k, v]) => [k, String(v).replace(/^Rs\. /, '₹')]),
      itemHead,
      itemRows: itemRows(bill),
    });
  };
  const donePrinting = useCallback(() => {
    setSheet(null);
    onPrintingChange?.(false);
  }, [onPrintingChange]);

  const shownBills = bills.filter((b) => !filterParty || b.partyId === filterParty);
  const nextBillNo = form.id ? form.billNo : nextNumber(prefix, state[listKey]);

  return (
    <>
      <PrintSheet sheet={sheet} onDone={donePrinting} />
      <div className={`space-y-6 ${sheet ? 'no-print' : ''}`}>
        <Card
          title={form.id ? `Edit ${billName} ${form.billNo}` : `New ${billName}`}
          subtitle={
            form.id
              ? 'Change ticks or rate and tap Update'
              : isWarping
              ? `Bill for warping work done for a party. Will be saved as ${nextBillNo}`
              : `Bill for beams supplied to a party. Will be saved as ${nextBillNo}`
          }
          rightAction={
            form.id ? (
              <Button variant="secondary" icon={X} onClick={reset}>
                Cancel Edit
              </Button>
            ) : null
          }
        >
          <form id={`${kind}-bill-form`} onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Party"
                required
                value={form.partyId}
                onChange={(e) => setForm({ ...form, partyId: e.target.value, beamIds: [] })}
                placeholder="Choose party..."
                options={(state.parties || []).map((p) => ({ value: p.id, label: p.name }))}
                helper="Beams of this party (and beams with no party) will be listed"
              />
              <DateBox label="Bill Date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DateBox label="Beams From" value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} helper="Optional date range" />
              <DateBox label="Beams To" value={form.toDate} onChange={(e) => setForm({ ...form, toDate: e.target.value })} helper="Optional date range" />
            </div>

            <div className="rounded border-2 border-border">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-table-header border-b border-border">
                <span className="text-base font-extrabold">
                  {isWarping ? 'Unbilled beams' : 'Beams not on a Beam Bill'} ({listed.length})
                </span>
                {listed.length > 0 && (
                  <button
                    type="button"
                    className="text-base font-bold text-primary hover:underline cursor-pointer"
                    onClick={() => setForm((f) => ({ ...f, beamIds: allTicked ? [] : listed.map((b) => b.id) }))}
                  >
                    {allTicked ? 'Untick all' : 'Tick all'}
                  </button>
                )}
              </div>
              {!form.partyId ? (
                <p className="px-3 py-4 text-base font-semibold text-text-muted">Choose a Party first to see beams.</p>
              ) : listed.length === 0 ? (
                <p className="px-3 py-4 text-base font-semibold text-text-muted">No beams available for this party and dates.</p>
              ) : (
                <ul className="divide-y divide-border max-h-80 overflow-y-auto">
                  {listed.map((b) => {
                    const on = form.beamIds.includes(b.id);
                    const Icon = on ? CheckSquare : Square;
                    return (
                      <li key={b.id}>
                        <button
                          type="button"
                          onClick={() => toggleBeam(b.id)}
                          aria-pressed={on}
                          className={`w-full min-h-[48px] px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-left cursor-pointer ${
                            on ? 'bg-primary-light' : 'bg-surface hover:bg-bg'
                          }`}
                        >
                          <Icon className={`w-6 h-6 flex-shrink-0 ${on ? 'text-primary' : 'text-text-muted'}`} />
                          <span className="font-extrabold">{b.beamNo}</span>
                          <span className="text-text-muted">{formatDateDisplay(b.date)}</span>
                          <span>{b.material}</span>
                          <span className="font-bold text-primary ml-auto">{formatQty(b.meter)} m</span>
                          {!b.partyId && <span className="text-sm font-bold text-accent">(no party)</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input label="Total Meter" readOnly value={`${formatQty(totalMeter)} m`} helper={`${ticked.length} ${ticked.length === 1 ? "beam" : "beams"} ticked`} />
              <Input
                label="Rate per Meter (₹)"
                required
                type="number"
                step="0.01"
                min="0"
                value={form.rate}
                onChange={(e) => setForm({ ...form, rate: e.target.value })}
                placeholder="0"
                helper={isWarping ? 'Default comes from Settings' : 'Price per meter of beam'}
              />
              <Input label="Amount" readOnly value={formatRupees(amount)} inputClassName="text-primary" helper="Automatic = Meter × Rate" />
              <Input
                label="Material"
                value={material}
                onChange={(e) => {
                  setMaterialTouched(true);
                  setForm({ ...form, material: e.target.value });
                }}
                placeholder="Filled from ticked beams"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {isWarping && (
                <Input label="Prepared By" value={form.preparedBy} onChange={(e) => setForm({ ...form, preparedBy: e.target.value })} />
              )}
              <Input label="Remarks" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional note..." />
            </div>

            {error && (
              <div role="alert" className="p-4 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2.5">
                <AlertCircle className="w-6 h-6 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <Button type="submit" icon={Save} className="w-full sm:w-auto sm:min-w-[200px]">
              {form.id ? 'Update Bill' : 'Save Bill'}
            </Button>
          </form>
        </Card>

        <Card title={`${billName} History`} subtitle="Totals update automatically if a beam entry is changed">
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-3 bg-bg p-3 rounded border border-border">
              <Select
                label="Filter by Party"
                className="flex-1 basis-full sm:basis-auto sm:min-w-[220px]"
                value={filterParty}
                onChange={(e) => setFilterParty(e.target.value)}
                placeholder="All Parties"
                options={(state.parties || []).map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
            <Table
              columns={[
                { key: 'billNo', label: 'Bill No', render: (r) => <span className="font-extrabold">{r.billNo}</span> },
                { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                { key: 'partyName', label: 'Party' },
                { key: 'beamNumbers', label: 'Beams' },
                { key: 'totalMeter', label: 'Total Meter', align: 'right', render: (r) => `${formatQty(r.totalMeter)} m` },
                { key: 'rate', label: 'Rate', align: 'right', render: (r) => formatRupees(r.rate) },
                { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.amount)}</span> },
                {
                  key: 'actions',
                  label: 'Actions',
                  align: 'center',
                  render: (r) => (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button variant="secondary" icon={Printer} className="px-3 min-h-[38px]" onClick={() => printBill(r)}>
                        Print
                      </Button>
                      <Button
                        variant="soft"
                        icon={FileDown}
                        className="px-3 min-h-[38px]"
                        onClick={() =>
                          exportBillPdf({
                            title: billName,
                            subtitle: `Bill No: ${r.billNo}`,
                            details: billDetails(r),
                            itemHead,
                            itemRows: itemRows(r),
                            filename: `${billName.replace(' ', '-')}-${r.billNo}.pdf`,
                          })
                        }
                      >
                        PDF
                      </Button>
                      <Button variant="secondary" icon={Edit3} className="px-3 min-h-[38px]" onClick={() => edit(r)}>
                        Edit
                      </Button>
                      <Button variant="outlineDanger" icon={Trash2} className="px-3 min-h-[38px]" onClick={() => setDeleteTarget(r)}>
                        Remove
                      </Button>
                    </div>
                  ),
                },
              ]}
              data={shownBills}
              emptyMessage={`No ${billName}s saved yet.`}
              emptyActionLabel="Make first bill"
              onEmptyAction={() => document.getElementById(`${kind}-bill-form`)?.scrollIntoView({ behavior: 'smooth' })}
            />
          </div>
        </Card>

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          message={
            deleteTarget
              ? `Remove ${billName} ${deleteTarget.billNo}? Its beams will become unbilled again.`
              : undefined
          }
          onConfirm={() => {
            if (deleteTarget) actions.deleteWarpBill(kind, deleteTarget.id);
          }}
        />
      </div>
    </>
  );
}
