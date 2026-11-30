import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Building2, Edit3, FileDown, FileText, Printer, Receipt, Save, Settings as SettingsIcon, Trash2, X } from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, getTodayString, isDateInFilter } from '../../utils/dateUtils';
import { formatQty, formatRupees, round2 } from '../../utils/formatters';
import { CHALLAN_GST_RATES, CHALLAN_GST_TYPES, calculateChallanGst } from '../../utils/gst';
import {
  DC_GROUPS_PER_PAGE,
  DC_PIECES_PER_PAGE,
  DC_ROWS_PER_GROUP,
  calcDcTotals,
  formatDcMeter,
  nextDcNumber,
} from '../../utils/deliveryChallan';
import { calcRoundOff, infoFromGst } from '../../utils/taxInvoice';
import { exportDeliveryChallanPdf, exportTaxInvoicePdf } from '../../utils/exportPdf';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ConfirmDialog from '../../components/ConfirmDialog';
import DateBox from '../../components/DateBox';
import DeliveryChallanPrint from '../../components/DeliveryChallanPrint';
import Input from '../../components/Input';
import PeriodFilter from '../../components/PeriodFilter';
import RowActionsMenu from '../../components/RowActionsMenu';
import Select from '../../components/Select';
import Table from '../../components/Table';
import TaxInvoicePrint from '../../components/TaxInvoicePrint';

// Selected factory is remembered per browser (convenience only)
const FACTORY_KEY = 'tanabana_dc_factory';
const readSavedFactory = () => {
  try {
    return localStorage.getItem(FACTORY_KEY) || '';
  } catch {
    return '';
  }
};
const writeSavedFactory = (id) => {
  try {
    localStorage.setItem(FACTORY_KEY, id);
  } catch {
    // ignore
  }
};

const textareaClass =
  'w-full min-h-[60px] px-3 py-1.5 rounded border text-sm font-medium text-text-main placeholder:text-text-muted/70 bg-surface border-border shadow-xs hover:border-border-strong';
const meterId = (i) => `dc-meter-${i}`;
const focusMeter = (i) => {
  const el = document.getElementById(meterId(i));
  if (el) {
    el.focus();
    el.select?.();
  }
};

// ---- Paper-style meter grid: 5 groups of SrNo + Meter, 12 rows each, like the printed challan ----
function MeterGrid({ meters, onChange }) {
  let lastFilled = -1;
  meters.forEach((m, i) => {
    if (String(m).trim() !== '') lastFilled = i;
  });
  // Always keep at least one empty box after the last meter; a new page opens when a page fills up
  const pageCount = Math.max(1, Math.ceil((lastFilled + 2) / DC_PIECES_PER_PAGE));

  const setAt = (i, value) => {
    const next = [...meters];
    while (next.length <= i) next.push('');
    next[i] = value;
    onChange(next);
  };
  const removeAt = (i) => onChange(meters.filter((_, j) => j !== i));
  const pasteAt = (i, e) => {
    const values = e.clipboardData
      .getData('text')
      .split(/[\s,;]+/)
      .map((v) => v.trim())
      .filter(Boolean);
    if (values.length < 2) return;
    e.preventDefault();
    const next = [...meters];
    values.forEach((v, k) => {
      while (next.length <= i + k) next.push('');
      next[i + k] = v;
    });
    onChange(next);
    setTimeout(() => focusMeter(i + values.length), 0);
  };
  const onKey = (i, e) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      focusMeter(i + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (i > 0) focusMeter(i - 1);
    } else if (e.key === 'ArrowRight' && e.ctrlKey) {
      e.preventDefault();
      focusMeter(i + DC_ROWS_PER_GROUP);
    } else if (e.key === 'ArrowLeft' && e.ctrlKey) {
      e.preventDefault();
      if (i >= DC_ROWS_PER_GROUP) focusMeter(i - DC_ROWS_PER_GROUP);
    }
  };

  return (
    <div className="space-y-3">
      {Array.from({ length: pageCount }).map((_, page) => {
        const start = page * DC_PIECES_PER_PAGE;
        const groups = Array.from({ length: DC_GROUPS_PER_PAGE }).map((__, g) => {
          const from = start + g * DC_ROWS_PER_GROUP;
          const total = round2(
            meters.slice(from, from + DC_ROWS_PER_GROUP).reduce((s, m) => s + (Number(m) > 0 ? Number(m) : 0), 0)
          );
          return { from, total };
        });
        return (
          <div key={page} className="space-y-1">
            {pageCount > 1 && (
              <div className="text-xs font-extrabold text-text-muted">
                Page {page + 1} • SrNo {start + 1} – {start + DC_PIECES_PER_PAGE}
              </div>
            )}
            <div className="overflow-x-auto rounded border border-border bg-surface">
              <table className="w-full min-w-[720px] border-collapse font-mono text-sm">
                <thead>
                  <tr className="bg-table-header border-b border-dashed border-border-strong">
                    {groups.map((g, gi) => (
                      <React.Fragment key={gi}>
                        <th className={`px-2 py-1.5 text-right font-extrabold text-text-main w-[6%] ${gi > 0 ? 'border-l border-border' : ''}`}>SrNo</th>
                        <th className="px-2 py-1.5 text-right font-extrabold text-text-main w-[14%]">Meter</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: DC_ROWS_PER_GROUP }).map((__, r) => (
                    <tr key={r}>
                      {groups.map((g, gi) => {
                        const i = g.from + r;
                        const value = meters[i] ?? '';
                        const filled = String(value).trim() !== '';
                        return (
                          <React.Fragment key={gi}>
                            <td
                              className={`px-2 py-0.5 text-right font-bold whitespace-nowrap ${filled ? 'text-text-main' : 'text-text-muted/60'} ${
                                gi > 0 ? 'border-l border-border' : ''
                              }`}
                            >
                              {i + 1}
                            </td>
                            <td className="px-1 py-0.5">
                              <div className="flex items-center gap-0.5">
                                <input
                                  id={meterId(i)}
                                  aria-label={`Meter for SrNo ${i + 1}`}
                                  inputMode="decimal"
                                  value={value}
                                  onChange={(e) => setAt(i, e.target.value.replace(/[^0-9.]/g, ''))}
                                  onKeyDown={(e) => onKey(i, e)}
                                  onPaste={(e) => pasteAt(i, e)}
                                  onBlur={(e) => {
                                    const n = Number(e.target.value);
                                    if (e.target.value !== '' && n > 0) setAt(i, n.toFixed(2));
                                  }}
                                  className="w-full min-w-0 h-7 px-1.5 rounded border border-border/60 hover:border-border-strong focus:border-primary bg-bg/40 focus:bg-surface text-right font-mono text-sm font-semibold text-text-main"
                                  placeholder=""
                                />
                                {filled ? (
                                  <button
                                    type="button"
                                    tabIndex={-1}
                                    onClick={() => removeAt(i)}
                                    aria-label={`Delete SrNo ${i + 1}`}
                                    title="Delete this meter (next SrNo move up)"
                                    className="p-0.5 rounded text-text-muted hover:text-danger flex-shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <span className="w-[18px] flex-shrink-0" />
                                )}
                              </div>
                            </td>
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-dashed border-border-strong bg-bg">
                    {groups.map((g, gi) => (
                      <React.Fragment key={gi}>
                        <td className={`px-2 py-1.5 text-left font-extrabold text-text-main ${gi > 0 ? 'border-l border-border' : ''}`}>
                          {gi === 0 ? 'Total' : ''}
                        </td>
                        <td className="px-2 py-1.5 pr-6 text-right font-extrabold text-primary">{g.total > 0 ? formatDcMeter(g.total) : ''}</td>
                      </React.Fragment>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function DeliveryChallanTab({ onPrintingChange }) {
  const { state, currentUser, isAdmin, actions, selectors } = useStore();
  const navigate = useNavigate();
  const factories = useMemo(() => state.factories || [], [state.factories]);
  const partyMap = useMemo(() => new Map((state.parties || []).map((p) => [p.id, p])), [state.parties]);
  const billMap = useMemo(() => new Map(selectors.selectChallans(state).map((b) => [b.id, b])), [state, selectors]);

  const [factoryId, setFactoryId] = useState(() => {
    const saved = readSavedFactory();
    return (state.factories || []).some((f) => f.id === saved) ? saved : '';
  });
  const factory = factories.find((f) => f.id === factoryId) || null;
  const factoryChallans = useMemo(
    () => (state.deliveryChallans || []).filter((c) => c.factoryId === factoryId),
    [state.deliveryChallans, factoryId]
  );
  const latestOf = (id) =>
    (state.deliveryChallans || [])
      .filter((c) => c.factoryId === id)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];

  // New challans copy HSN / GST from the factory's last challan
  const emptyForm = (last = latestOf(factoryId)) => ({
    id: null,
    challanNo: '',
    date: getTodayString(),
    partyId: '',
    partyName: '',
    partyAddress: '',
    partyGst: '',
    partyState: '',
    partyStateCode: '',
    partyPan: '',
    hsnCode: last?.hsnCode || '',
    brokerId: '',
    quality: '',
    meters: [],
    rate: '',
    gstType: last?.gstType || 'cgst_sgst',
    gstRate: last ? String(last.gstRate ?? 5) : '5',
    orderNo: '',
    orderDate: '',
    lrNo: '',
    lrDate: '',
    vehicleNo: '',
    destination: '',
    transportName: '',
    remarks: '',
  });
  const [form, setForm] = useState(() => emptyForm());
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [partySearch, setPartySearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [printJob, setPrintJob] = useState(null); // { type: 'dc' | 'bill', dc, bill }

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const chooseFactory = (id) => {
    setFactoryId(id);
    writeSavedFactory(id);
    setError('');
    setForm(emptyForm(latestOf(id)));
  };

  const totals = calcDcTotals(form.meters.map((meter) => ({ meter })));
  const nextNo = nextDcNumber(state.deliveryChallans, factoryId);
  const gstCalc = calculateChallanGst({
    basicAmount: round2(totals.totalMeters * Number(form.rate || 0)),
    gstType: form.gstType,
    gstRate: form.gstRate,
  });
  const roundOff = calcRoundOff(gstCalc.grandTotal);
  const finalAmount = round2(gstCalc.grandTotal + roundOff);

  // GST number -> State / Code / PAN (only fills empty boxes)
  const fillFromGst = (gst, f) => {
    const info = infoFromGst(gst);
    return {
      partyState: f.partyState || info.state,
      partyStateCode: f.partyStateCode || info.code,
      partyPan: f.partyPan || info.pan,
    };
  };
  const pickParty = (partyId) => {
    const p = partyMap.get(partyId);
    setForm((f) => {
      if (!p) return { ...f, partyId };
      const base = { ...f, partyId, partyName: p.name, partyGst: p.gst || '', partyAddress: f.partyAddress || p.city || '', partyState: '', partyStateCode: '', partyPan: '' };
      return { ...base, ...fillFromGst(p.gst, base) };
    });
  };

  const reset = (last) => {
    setForm(emptyForm(last));
    setError('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    const res = actions.saveDeliveryChallan({ ...form, factoryId, pieces: form.meters.map((meter) => ({ meter })) });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    reset({ hsnCode: form.hsnCode, gstType: form.gstType, gstRate: form.gstRate });
  };

  const edit = (c) => {
    setError('');
    setForm({
      ...emptyForm(c),
      id: c.id,
      challanNo: c.challanNo,
      date: c.date,
      partyId: c.partyId || '',
      partyName: c.partyName || '',
      partyAddress: c.partyAddress || '',
      partyGst: c.partyGst || '',
      partyState: c.partyState || '',
      partyStateCode: c.partyStateCode || '',
      partyPan: c.partyPan || '',
      brokerId: c.brokerId || '',
      quality: c.quality || '',
      meters: (c.pieces || []).map((p) => formatDcMeter(p.meter)),
      rate: c.rate !== undefined && c.rate !== null ? String(c.rate) : '',
      gstType: c.gstType || 'cgst_sgst',
      gstRate: String(c.gstRate ?? 5),
      orderNo: c.orderNo || '',
      orderDate: c.orderDate || '',
      lrNo: c.lrNo || '',
      lrDate: c.lrDate || '',
      vehicleNo: c.vehicleNo || '',
      destination: c.destination || '',
      transportName: c.transportName || '',
      remarks: c.remarks || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const history = useMemo(() => {
    const q = partySearch.trim().toLowerCase();
    return factoryChallans
      .filter((c) => isDateInFilter(c.date, period, fromDate, toDate))
      .filter((c) => !q || String(c.partyName || '').toLowerCase().includes(q))
      .map((c) => ({ ...c, bill: c.challanBillId ? billMap.get(c.challanBillId) : null }))
      .sort(
        (a, b) =>
          (b.date || '').localeCompare(a.date || '') ||
          Number(b.challanNo) - Number(a.challanNo) ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
      );
  }, [factoryChallans, billMap, period, fromDate, toDate, partySearch]);
  const historyPcs = history.reduce((s, c) => s + Number(c.totalPieces || 0), 0);
  const historyMeters = round2(history.reduce((s, c) => s + Number(c.totalMeters || 0), 0));
  const historyAmount = round2(history.reduce((s, c) => s + Number(c.bill?.grandTotal || 0), 0));

  const factoryOf = (c) => factories.find((f) => f.id === c.factoryId);
  const startPrint = (job) => {
    onPrintingChange?.(true);
    setPrintJob(job);
  };
  const donePrinting = useCallback(() => {
    setPrintJob(null);
    onPrintingChange?.(false);
  }, [onPrintingChange]);
  const safeName = String(factory?.name || 'Factory').replace(/[^A-Za-z0-9]+/g, '-');
  const downloadDcPdf = (c) =>
    exportDeliveryChallanPdf({ challan: c, factory: factoryOf(c), filename: `Delivery-Challan-${safeName}-${c.challanNo}.pdf` });
  const downloadBillPdf = (c) =>
    c.bill && exportTaxInvoicePdf({ bill: c.bill, dc: c, factory: factoryOf(c), filename: `Tax-Invoice-${safeName}-${c.bill.challanNo}.pdf` });

  const activeFactories = factories.filter((f) => f.status !== 'Inactive' || f.id === factoryId);
  const qualityOptions = Array.from(new Set([...(state.clothQualities || []), ...(form.quality ? [form.quality] : [])]));
  const gstPresetValue = CHALLAN_GST_RATES.includes(Number(form.gstRate)) ? String(Number(form.gstRate)) : 'custom';

  return (
    <>
      <DeliveryChallanPrint
        challan={printJob?.type === 'dc' ? printJob.dc : null}
        factory={printJob ? factoryOf(printJob.dc) : null}
        onDone={donePrinting}
      />
      <TaxInvoicePrint
        bill={printJob?.type === 'bill' ? printJob.bill : null}
        dc={printJob?.dc}
        factory={printJob ? factoryOf(printJob.dc) : null}
        onDone={donePrinting}
      />
      <div className={`space-y-4 ${printJob ? 'no-print' : ''}`}>
        {/* Factory selection comes first */}
        <Card title="Select Factory" subtitle="Delivery Challans are saved and numbered separately for each factory">
          {factories.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded border border-dashed border-border-strong bg-bg">
              <div className="flex items-center gap-2 text-sm font-semibold text-text-main">
                <Building2 className="w-5 h-5 text-primary flex-shrink-0" />
                <span>
                  {isAdmin
                    ? 'No factory added yet. Add your factory / company details (name, address, GST, PAN) first.'
                    : 'No factory added yet. Ask Admin to add factory details in Settings.'}
                </span>
              </div>
              {isAdmin && (
                <Button size="sm" icon={SettingsIcon} onClick={() => navigate('/settings')}>
                  Add Factory in Settings
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
              <Select
                label="Factory"
                required
                value={factoryId}
                onChange={(e) => chooseFactory(e.target.value)}
                placeholder="Choose factory..."
                options={activeFactories.map((f) => ({ value: f.id, label: f.name }))}
                helper={form.id ? 'Finish or cancel the edit before changing factory' : undefined}
                disabled={Boolean(form.id)}
              />
              {factory && (
                <div className="md:col-span-2 p-2.5 rounded border border-border bg-bg text-sm">
                  <div className="font-extrabold text-text-main">{factory.name}</div>
                  <div className="text-text-muted font-medium">{factory.address || 'Address not added'}</div>
                  <div className="flex flex-wrap gap-x-4 text-xs font-bold text-text-muted mt-0.5">
                    <span>GST: {factory.gst || '-'}</span>
                    <span>PAN: {factory.pan || '-'}</span>
                    {factory.phone && <span>Phone: {factory.phone}</span>}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        {factory && isAdmin && (
          <Card
            title={form.id ? `Edit Delivery Challan ${form.challanNo}` : 'New Delivery Challan'}
            subtitle={
              form.id
                ? `${factory.name} • The linked Challan Bill updates when you save`
                : `${factory.name} • Will be saved as Challan No ${form.challanNo || nextNo}. A Challan Bill is made automatically.`
            }
            rightAction={
              form.id ? (
                <Button size="sm" variant="secondary" icon={X} onClick={() => reset(latestOf(factoryId))}>
                  Cancel Edit
                </Button>
              ) : null
            }
          >
            <form id="dc-form" onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input
                  label="Challan No"
                  value={form.challanNo}
                  onChange={(e) => set({ challanNo: e.target.value })}
                  placeholder={nextNo}
                  helper={form.id ? 'Unique for this factory' : `Leave blank for next number (${nextNo})`}
                />
                <DateBox label="Challan Date" required value={form.date} onChange={(e) => set({ date: e.target.value })} />
                <Input label="HSN Code" value={form.hsnCode} onChange={(e) => set({ hsnCode: e.target.value })} placeholder="Example: 5407" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Select
                  label="Party"
                  required
                  value={form.partyId}
                  onChange={(e) => pickParty(e.target.value)}
                  placeholder="Choose saved party..."
                  options={(state.parties || []).map((p) => ({ value: p.id, label: p.name }))}
                  helper={(state.parties || []).length === 0 ? 'Add the party in Parties page first' : 'Challan Bill is made for this party'}
                />
                <Input
                  label="Party Name (on print)"
                  required
                  value={form.partyName}
                  onChange={(e) => set({ partyName: e.target.value })}
                  placeholder="Example: Moon Tex"
                />
                <Input
                  label="Party GST Number"
                  value={form.partyGst}
                  onChange={(e) => {
                    const gst = e.target.value.toUpperCase();
                    setForm((f) => ({ ...f, partyGst: gst, ...fillFromGst(gst, f) }));
                  }}
                  placeholder="24ABCDE1234F1Z5"
                  helper="State, Code and PAN fill automatically"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1 md:col-span-3 lg:col-span-1 lg:row-span-2">
                  <label htmlFor="dc-party-address" className="text-xs sm:text-sm font-semibold text-text-main">
                    Party Address
                  </label>
                  <textarea
                    id="dc-party-address"
                    rows={3}
                    className={textareaClass}
                    value={form.partyAddress}
                    onChange={(e) => set({ partyAddress: e.target.value })}
                    placeholder={'Shop No. 5, New Cloth Market,\nBhagatalav, Surat - 395003'}
                  />
                  <p className="text-xs font-medium text-text-muted">Each line prints on a new line</p>
                </div>
                <div className="grid grid-cols-3 gap-3 md:col-span-3 lg:col-span-2">
                  <Input label="State" value={form.partyState} onChange={(e) => set({ partyState: e.target.value })} placeholder="Gujarat" />
                  <Input label="State Code" value={form.partyStateCode} onChange={(e) => set({ partyStateCode: e.target.value })} placeholder="24" />
                  <Input label="Party PAN" value={form.partyPan} onChange={(e) => set({ partyPan: e.target.value.toUpperCase() })} placeholder="AAAAA1111A" />
                </div>
                <div className="grid grid-cols-2 gap-3 md:col-span-3 lg:col-span-2">
                  <Input label="Order No" value={form.orderNo} onChange={(e) => set({ orderNo: e.target.value })} placeholder="Optional, e.g. PO-1456" />
                  <DateBox label="Order Date" value={form.orderDate} onChange={(e) => set({ orderDate: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Select
                  label="Quality"
                  required
                  value={form.quality}
                  onChange={(e) => set({ quality: e.target.value })}
                  placeholder="Choose quality..."
                  options={qualityOptions}
                  helper="Taka stock of this quality reduces through the Challan Bill"
                />
                <Select
                  label="Broker"
                  value={form.brokerId}
                  onChange={(e) => set({ brokerId: e.target.value })}
                  placeholder="No broker"
                  options={(state.brokers || [])
                    .filter((b) => b.status !== 'Inactive' || b.id === form.brokerId)
                    .map((b) => ({ value: b.id, label: b.name }))}
                />
              </div>

              {/* Meter entries — same layout as the printed challan */}
              <div className="p-3 rounded-card border border-border bg-bg space-y-2">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-text-main">Meter Entries</div>
                    <div className="text-xs font-medium text-text-muted">
                      Type meter and press Enter to go to the next SrNo. Paste many meters at once. ✕ deletes a meter and moves the rest up.
                    </div>
                  </div>
                  <div className="flex gap-2 text-sm font-extrabold">
                    <span className="bg-surface border border-border rounded px-2.5 py-1">
                      Total Pcs : <span className="text-primary">{totals.totalPieces}</span>
                    </span>
                    <span className="bg-surface border border-border rounded px-2.5 py-1">
                      Meters : <span className="text-primary">{formatDcMeter(totals.totalMeters)}</span>
                    </span>
                  </div>
                </div>
                <MeterGrid meters={form.meters} onChange={(meters) => set({ meters })} />
              </div>

              {/* Linked Challan Bill (Tax Invoice) */}
              <div className="p-3 rounded-card border border-border bg-bg space-y-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-primary">
                  <Receipt className="w-4 h-4" />
                  <span>Challan Bill (Tax Invoice) — made automatically on save</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <Input
                    label="Rate per Meter (₹)"
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.rate}
                    onChange={(e) => set({ rate: e.target.value })}
                    placeholder="0"
                  />
                  <Select
                    label="GST Type"
                    value={form.gstType}
                    onChange={(e) => set({ gstType: e.target.value, gstRate: e.target.value === 'none' ? '0' : Number(form.gstRate) > 0 ? form.gstRate : '5' })}
                    placeholder=""
                    options={CHALLAN_GST_TYPES}
                  />
                  <Select
                    label="GST Rate"
                    disabled={form.gstType === 'none'}
                    value={form.gstType === 'none' ? '0' : gstPresetValue}
                    onChange={(e) => {
                      if (e.target.value !== 'custom') set({ gstRate: e.target.value });
                    }}
                    placeholder=""
                    options={
                      form.gstType === 'none'
                        ? [{ value: '0', label: '0% (No GST)' }]
                        : [...CHALLAN_GST_RATES.map((r) => ({ value: String(r), label: `${r}%` })), { value: 'custom', label: 'Custom %' }]
                    }
                  />
                  <Input
                    label="GST %"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    disabled={form.gstType === 'none'}
                    value={form.gstType === 'none' ? '0' : form.gstRate}
                    onChange={(e) => set({ gstRate: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs sm:text-sm">
                  {[
                    ['Total Rs.', formatRupees(gstCalc.basicAmount, true)],
                    ...(gstCalc.gstType === 'cgst_sgst'
                      ? [
                          [`CGST ${formatQty(round2(gstCalc.gstRate / 2))}%`, formatRupees(gstCalc.cgstAmount, true)],
                          [`SGST ${formatQty(round2(gstCalc.gstRate / 2))}%`, formatRupees(gstCalc.sgstAmount, true)],
                        ]
                      : gstCalc.gstType === 'igst'
                      ? [[`IGST ${formatQty(gstCalc.gstRate)}%`, formatRupees(gstCalc.igstAmount, true)]]
                      : []),
                    ['Rounded Off', formatRupees(roundOff, true)],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-surface border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">{k}</div>
                      <div className="font-extrabold text-text-main mt-0.5">{v}</div>
                    </div>
                  ))}
                  <div className="bg-primary-light border border-primary rounded px-2.5 py-1.5">
                    <div className="text-xs font-bold text-primary">Final Amount</div>
                    <div className="text-base font-extrabold text-primary mt-0.5">{formatRupees(finalAmount, true)}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <Input label="L.R. No" value={form.lrNo} onChange={(e) => set({ lrNo: e.target.value })} placeholder="Optional" />
                <DateBox label="L.R. Date" value={form.lrDate} onChange={(e) => set({ lrDate: e.target.value })} />
                <Input label="Vehicle No" value={form.vehicleNo} onChange={(e) => set({ vehicleNo: e.target.value.toUpperCase() })} placeholder="GJ05AB1234" />
                <Input label="Destination" value={form.destination} onChange={(e) => set({ destination: e.target.value })} placeholder="Ahmedabad" />
                <Input label="Transport" value={form.transportName} onChange={(e) => set({ transportName: e.target.value })} placeholder="Shree Roadlines" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  label="Issued By"
                  readOnly
                  value={form.id ? (state.deliveryChallans || []).find((c) => c.id === form.id)?.createdBy || '' : currentUser?.name || ''}
                />
                <Input label="Remarks" value={form.remarks} onChange={(e) => set({ remarks: e.target.value })} placeholder="Optional (not printed)" />
              </div>

              {error && (
                <div role="alert" className="p-3 rounded border border-danger bg-bg text-danger text-sm font-bold flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <Button type="submit" icon={Save} className="w-full sm:w-auto sm:min-w-[170px]">
                {form.id ? 'Update Challan + Bill' : 'Save Challan + Make Bill'}
              </Button>
            </form>
          </Card>
        )}

        {factory && (
          <Card
            title="Delivery Challan History"
            subtitle={`${factory.name} • ${isAdmin ? 'Print challan or bill, edit or remove' : 'All delivery challans (view only)'}`}
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-end gap-2.5 bg-bg p-2.5 rounded border border-border">
                <PeriodFilter value={period} onChange={setPeriod} fromDate={fromDate} toDate={toDate} onFromChange={setFromDate} onToChange={setToDate} />
                <Input
                  label="Party"
                  className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
                  value={partySearch}
                  onChange={(e) => setPartySearch(e.target.value)}
                  placeholder="Search party name..."
                />
              </div>
              <Table
                columns={[
                  { key: 'challanNo', label: 'Challan No', render: (r) => <span className="font-extrabold whitespace-nowrap">{r.challanNo}</span> },
                  { key: 'date', label: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDateDisplay(r.date)}</span> },
                  { key: 'partyName', label: 'Party', render: (r) => <span className="inline-block min-w-[120px]">{r.partyName}</span> },
                  { key: 'quality', label: 'Quality' },
                  { key: 'totalPieces', label: 'Pcs', align: 'right', render: (r) => <span className="whitespace-nowrap">{formatQty(r.totalPieces)}</span> },
                  { key: 'totalMeters', label: 'Meters', align: 'right', render: (r) => <span className="font-bold whitespace-nowrap">{formatDcMeter(r.totalMeters)} m</span> },
                  {
                    key: 'bill',
                    label: 'Challan Bill',
                    render: (r) =>
                      r.bill ? (
                        <span className="font-bold whitespace-nowrap">{r.bill.challanNo}</span>
                      ) : (
                        <span className="text-xs font-bold text-text-muted whitespace-nowrap">No bill — edit & save</span>
                      ),
                  },
                  ...(isAdmin
                    ? [
                        {
                          key: 'amount',
                          label: 'Bill Amount',
                          align: 'right',
                          render: (r) => (r.bill ? <span className="font-extrabold text-primary whitespace-nowrap">{formatRupees(r.bill.grandTotal)}</span> : '-'),
                        },
                      ]
                    : []),
                  {
                    key: 'actions',
                    label: 'Actions',
                    align: 'center',
                    render: (r) => (
                      <RowActionsMenu
                        ariaLabel={`Actions for delivery challan ${r.challanNo}`}
                        items={[
                          { label: 'Print Challan', icon: Printer, onClick: () => startPrint({ type: 'dc', dc: r }) },
                          { label: 'Challan PDF', icon: FileDown, onClick: () => downloadDcPdf(r) },
                          r.bill && { label: 'Print Bill (Tax Invoice)', icon: FileText, onClick: () => startPrint({ type: 'bill', dc: r, bill: r.bill }) },
                          r.bill && { label: 'Bill PDF', icon: FileDown, onClick: () => downloadBillPdf(r) },
                          isAdmin && { label: 'Edit', icon: Edit3, onClick: () => edit(r) },
                          isAdmin && { label: 'Remove', icon: Trash2, tone: 'danger', onClick: () => setDeleteTarget(r) },
                        ]}
                      />
                    ),
                  },
                ]}
                data={history}
                emptyMessage="No delivery challans for this factory yet."
                emptyActionLabel={isAdmin ? 'Make first delivery challan' : undefined}
                onEmptyAction={isAdmin ? () => document.getElementById('dc-form')?.scrollIntoView({ behavior: 'smooth' }) : undefined}
                footerRow={
                  history.length > 0 ? (
                    <tr>
                      <td colSpan={4} className="px-2.5 py-2 text-right">
                        {history.length} challans • Total:
                      </td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap">{formatQty(historyPcs)}</td>
                      <td className="px-2.5 py-2 text-right text-primary whitespace-nowrap">{formatDcMeter(historyMeters)} m</td>
                      <td />
                      {isAdmin && <td className="px-2.5 py-2 text-right text-primary whitespace-nowrap">{formatRupees(historyAmount)}</td>}
                      <td />
                    </tr>
                  ) : null
                }
              />
            </div>
          </Card>
        )}

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          message={
            deleteTarget
              ? `Remove Delivery Challan ${deleteTarget.challanNo} of ${deleteTarget.partyName}?${
                  deleteTarget.bill ? ` Its Challan Bill ${deleteTarget.bill.challanNo} will also be removed and stock will come back.` : ''
                }`
              : undefined
          }
          onConfirm={() => {
            if (deleteTarget) actions.deleteDeliveryChallan(deleteTarget.id);
          }}
        />
      </div>
    </>
  );
}
