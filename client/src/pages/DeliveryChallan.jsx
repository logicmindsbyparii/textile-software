import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Building2, Edit3, FileDown, FileText, Layers, Plus, Printer, Receipt, Ruler, Save, Settings as SettingsIcon, Shirt, Trash2, X } from 'lucide-react';
import { useStore } from '../store';
import { formatDateDisplay, getTodayString, isDateInFilter } from '../utils/dateUtils';
import { formatQty, formatRupees, round2 } from '../utils/formatters';
import { CHALLAN_GST_RATES, CHALLAN_GST_TYPES, calculateChallanGst, calculateChallanItemsSummary } from '../utils/gst';
import {
  DC_GROUPS_PER_PAGE,
  DC_PIECES_PER_PAGE,
  DC_ROWS_PER_GROUP,
  calcDcTotals,
  formatDcMeter,
  nextDcNumber,
} from '../utils/deliveryChallan';
import { calcRoundOff, infoFromGst } from '../utils/taxInvoice';
import { exportDeliveryChallanPdf, exportTaxInvoicePdf } from '../utils/exportPdf';
import Button from '../components/Button';
import Card from '../components/Card';
import ConfirmDialog from '../components/ConfirmDialog';
import DateBox from '../components/DateBox';
import DeliveryChallanPrint from '../components/DeliveryChallanPrint';
import HelpButton from '../components/HelpButton';
import Input from '../components/Input';
import PeriodFilter from '../components/PeriodFilter';
import RowActionsMenu from '../components/RowActionsMenu';
import Select from '../components/Select';
import Table from '../components/Table';
import TaxInvoicePrint from '../components/TaxInvoicePrint';

const HELP = [
  '1. Choose the Factory first. Each factory has its own challan numbers and history.',
  '2. Then choose 1. Cloth or 2. Saree. Cloth: type each taka meter and press Enter. Saree: add Design No, Saree Quality, Pieces and Rate rows.',
  '3. Saving a Delivery Challan also creates its linked Challan Bill (Tax Invoice) with GST and updates cloth/saree stock.',
  '4. Print or download PDF for both Delivery Challan (with 5 SrNo / Meter columns) and Tax Invoice.',
  '5. Add or edit factory name, address, GST and PAN in Settings > Factories.',
];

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

const emptySareeItem = (quality = '') => ({ designNo: '', quality, qty: '', rate: '' });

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

export default function DeliveryChallan() {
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
  // Step 2 after the factory: what is being sent — 'cloth' (meters) or 'saree' (pieces). Empty until chosen.
  const [itemType, setItemType] = useState('');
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
    sareeItems: [emptySareeItem(state.sareeQualities?.[0] || '')],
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
  const setSareeItem = (i, patch) =>
    setForm((f) => ({ ...f, sareeItems: f.sareeItems.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));
  const designList = useMemo(
    () => Array.from(new Set((state.sareeEntries || []).map((e) => e.designNo).filter(Boolean))),
    [state.sareeEntries]
  );

  const chooseType = (t) => {
    setItemType(t);
    setError('');
  };

  const chooseFactory = (id) => {
    setFactoryId(id);
    writeSavedFactory(id);
    setError('');
    setForm(emptyForm(latestOf(id)));
  };

  const isSaree = itemType === 'saree';
  const clothTotals = calcDcTotals(form.meters.map((meter) => ({ meter })));
  const sareeSummary = calculateChallanItemsSummary(
    form.sareeItems.map((it) => ({ kind: 'saree', qty: Number(it.qty || 0), rate: Number(it.rate || 0) }))
  );
  const totals = isSaree ? { totalPieces: sareeSummary.totalPieces, totalMeters: 0 } : clothTotals;
  const nextNo = nextDcNumber(state.deliveryChallans, factoryId);
  const gstCalc = calculateChallanGst({
    basicAmount: isSaree ? sareeSummary.basicAmount : round2(clothTotals.totalMeters * Number(form.rate || 0)),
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
    const res = actions.saveDeliveryChallan({ ...form, factoryId, itemType, pieces: form.meters.map((meter) => ({ meter })) });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    reset({ hsnCode: form.hsnCode, gstType: form.gstType, gstRate: form.gstRate });
  };

  const edit = (c) => {
    setError('');
    setItemType(c.itemType === 'saree' ? 'saree' : 'cloth');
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
      sareeItems: (c.sareeItems || []).length
        ? c.sareeItems.map((it) => ({ designNo: it.designNo, quality: it.quality, qty: String(it.qty), rate: String(it.rate ?? '') }))
        : [emptySareeItem(state.sareeQualities?.[0] || '')],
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
      .filter((c) => (c.itemType === 'saree' ? 'saree' : 'cloth') === itemType)
      .filter((c) => isDateInFilter(c.date, period, fromDate, toDate))
      .filter((c) => !q || String(c.partyName || '').toLowerCase().includes(q))
      .map((c) => ({ ...c, bill: c.challanBillId ? billMap.get(c.challanBillId) : null }))
      .sort(
        (a, b) =>
          (b.date || '').localeCompare(a.date || '') ||
          Number(b.challanNo) - Number(a.challanNo) ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
      );
  }, [factoryChallans, billMap, itemType, period, fromDate, toDate, partySearch]);
  const typeCount = (t) => factoryChallans.filter((c) => (c.itemType === 'saree' ? 'saree' : 'cloth') === t).length;
  const historyPcs = history.reduce((s, c) => s + Number(c.totalPieces || 0), 0);
  const historyMeters = round2(history.reduce((s, c) => s + Number(c.totalMeters || 0), 0));
  const historyAmount = round2(history.reduce((s, c) => s + Number(c.bill?.grandTotal || 0), 0));

  const factoryOf = (c) => factories.find((f) => f.id === c.factoryId);
  const startPrint = (job) => {
    setPrintJob(job);
  };
  const donePrinting = useCallback(() => {
    setPrintJob(null);
  }, []);
  const safeName = String(factory?.name || 'Factory').replace(/[^A-Za-z0-9]+/g, '-');
  const downloadDcPdf = (c) =>
    exportDeliveryChallanPdf({ challan: c, factory: factoryOf(c), filename: `Delivery-Challan-${safeName}-${c.challanNo}.pdf` });
  const downloadBillPdf = (c) =>
    c.bill && exportTaxInvoicePdf({ bill: c.bill, dc: c, factory: factoryOf(c), filename: `Tax-Invoice-${safeName}-${c.bill.challanNo}.pdf` });

  const activeFactories = factories.filter((f) => f.status !== 'Inactive' || f.id === factoryId);
  const qualityOptions = Array.from(new Set([...(state.clothQualities || []), ...(form.quality ? [form.quality] : [])]));
  const sareeQualityOptions = (current) => Array.from(new Set([...(state.sareeQualities || []), ...(current ? [current] : [])]));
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
        <div className="no-print flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-text-main">Delivery Challan</h1>
            <p className="text-sm font-medium text-text-muted mt-0.5">
              {isAdmin
                ? 'Factory-wise cloth & saree delivery challans, GST challan bills and Tax Invoice printing'
                : 'View factory-wise cloth & saree delivery challans'}
            </p>
          </div>
          <HelpButton title="Delivery Challan Help" lines={HELP} />
        </div>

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

        {/* Step 2: Cloth or Saree */}
        {factory && (
          <Card title="Select Challan Type" subtitle="What are you sending? Choose one to open the Delivery Challan">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'cloth', no: 1, label: 'Cloth', sub: 'Taka meters • SrNo / Meter grid', icon: Ruler },
                { id: 'saree', no: 2, label: 'Saree', sub: 'Design No • Quality • Pieces', icon: Shirt },
              ].map((t) => {
                const active = itemType === t.id;
                const locked = Boolean(form.id) && !active;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={locked}
                    onClick={() => chooseType(t.id)}
                    aria-pressed={active}
                    className={`flex items-center gap-3 p-3 rounded-card border text-left transition-colors ${
                      active ? 'border-primary bg-primary-light' : 'border-border bg-surface hover:border-border-strong'
                    } ${locked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <span
                      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-extrabold ${
                        active ? 'bg-primary text-surface' : 'bg-bg text-primary border border-border'
                      }`}
                    >
                      {t.no}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-1.5 font-extrabold text-text-main">
                        <t.icon className="w-4 h-4 text-primary" />
                        {t.label}
                      </span>
                      <span className="block text-xs font-semibold text-text-muted">{t.sub}</span>
                    </span>
                    <span className="text-xs font-extrabold text-text-muted bg-bg border border-border rounded px-2 py-0.5">{typeCount(t.id)}</span>
                  </button>
                );
              })}
            </div>
            {form.id && <p className="text-xs font-semibold text-text-muted mt-2">Type cannot be changed while editing.</p>}
          </Card>
        )}

        {factory && itemType && isAdmin && (
          <Card
            title={form.id ? `Edit ${isSaree ? 'Saree' : 'Cloth'} Delivery Challan ${form.challanNo}` : `New Delivery Challan — ${isSaree ? 'Saree' : 'Cloth'}`}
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
                {!isSaree && (
                <Select
                  label="Quality"
                  required
                  value={form.quality}
                  onChange={(e) => set({ quality: e.target.value })}
                  placeholder="Choose quality..."
                  options={qualityOptions}
                  helper="Taka stock of this quality reduces through the Challan Bill"
                />
                )}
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

              {isSaree ? (
              <div className="p-3 rounded-card border border-border bg-bg space-y-2">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-text-main">
                    <Layers className="w-4 h-4 text-primary" />
                    <span>Saree Items</span>
                  </div>
                  <span className="bg-surface border border-border rounded px-2.5 py-1 text-sm font-extrabold">
                    Total Pcs : <span className="text-primary">{formatQty(totals.totalPieces)}</span>
                  </span>
                </div>
                {form.sareeItems.map((it, i) => (
                  <div key={i} className="p-2.5 rounded border border-border bg-surface">
                    <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 items-start">
                      <div className="hidden lg:flex flex-col gap-1">
                        <span className="text-xs sm:text-sm font-semibold text-text-main">SrNo</span>
                        <span className="min-h-[36px] flex items-center text-sm font-extrabold text-text-muted">{i + 1}</span>
                      </div>
                      <Input
                        label="Design No"
                        required
                        id={`dc-design-${i}`}
                        list="dc-saree-designs"
                        value={it.designNo}
                        onChange={(e) => setSareeItem(i, { designNo: e.target.value })}
                        placeholder="D-501"
                      />
                      <Select
                        label="Saree Quality"
                        required
                        id={`dc-squality-${i}`}
                        value={it.quality}
                        onChange={(e) => setSareeItem(i, { quality: e.target.value })}
                        placeholder="Choose..."
                        options={sareeQualityOptions(it.quality)}
                      />
                      <Input
                        label="Pieces"
                        required
                        id={`dc-sqty-${i}`}
                        type="number"
                        step="1"
                        min="0"
                        value={it.qty}
                        onChange={(e) => setSareeItem(i, { qty: e.target.value })}
                        placeholder="0"
                      />
                      <Input
                        label="Rate / piece (₹)"
                        required
                        id={`dc-srate-${i}`}
                        type="number"
                        step="0.01"
                        min="0"
                        value={it.rate}
                        onChange={(e) => setSareeItem(i, { rate: e.target.value })}
                        placeholder="0"
                        helper={formatRupees(Number(it.qty || 0) * Number(it.rate || 0))}
                      />
                      <div className="flex lg:pt-6">
                        {form.sareeItems.length > 1 && (
                          <Button
                            size="sm"
                            variant="outlineDanger"
                            icon={Trash2}
                            className="w-full min-h-[36px]"
                            onClick={() => setForm((f) => ({ ...f, sareeItems: f.sareeItems.filter((_, j) => j !== i) }))}
                          >
                            Remove row
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <datalist id="dc-saree-designs">
                  {designList.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
                <Button
                  size="sm"
                  variant="soft"
                  icon={Plus}
                  onClick={() => setForm((f) => ({ ...f, sareeItems: [...f.sareeItems, emptySareeItem(state.sareeQualities?.[0] || '')] }))}
                >
                  Add another item
                </Button>
                {(state.sareeQualities || []).length === 0 && (
                  <p className="text-xs font-semibold text-danger">No Saree Quality added yet. Add one in the Qualities page first.</p>
                )}
              </div>
              ) : (
              /* Meter entries — same layout as the printed challan */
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
              )}

              {/* Linked Challan Bill (Tax Invoice) */}
              <div className="p-3 rounded-card border border-border bg-bg space-y-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-primary">
                  <Receipt className="w-4 h-4" />
                  <span>Challan Bill (Tax Invoice) — made automatically on save</span>
                </div>
                <div className={`grid grid-cols-1 gap-3 ${isSaree ? 'md:grid-cols-3' : 'md:grid-cols-4'}`}>
                  {!isSaree && (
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
                  )}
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

        {factory && itemType && (
          <Card
            title={`${isSaree ? 'Saree' : 'Cloth'} Delivery Challan History`}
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
                  isSaree
                    ? {
                        key: 'sareeItems',
                        label: 'Design / Quality',
                        render: (r) => (
                          <div className="space-y-0.5">
                            {(r.sareeItems || []).map((it, i) => (
                              <div key={i} className="whitespace-nowrap">
                                {it.designNo} • {it.quality}: {formatQty(it.qty)} pcs
                              </div>
                            ))}
                          </div>
                        ),
                      }
                    : { key: 'quality', label: 'Quality' },
                  { key: 'totalPieces', label: 'Pcs', align: 'right', render: (r) => <span className={`whitespace-nowrap ${isSaree ? 'font-bold' : ''}`}>{formatQty(r.totalPieces)}</span> },
                  ...(isSaree
                    ? []
                    : [{ key: 'totalMeters', label: 'Meters', align: 'right', render: (r) => <span className="font-bold whitespace-nowrap">{formatDcMeter(r.totalMeters)} m</span> }]),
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
                      {!isSaree && <td className="px-2.5 py-2 text-right text-primary whitespace-nowrap">{formatDcMeter(historyMeters)} m</td>}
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
