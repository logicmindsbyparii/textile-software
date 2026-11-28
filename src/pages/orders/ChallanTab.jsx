import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronDown, Edit3, FileDown, Plus, Printer, Save, Trash2, X } from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, getTodayString, isDateInFilter } from '../../utils/dateUtils';
import { formatQty, formatRupees, formatRupeesPdf, round2 } from '../../utils/formatters';
import { nextNumber } from '../../utils/numbering';
import { exportBillPdf } from '../../utils/exportPdf';
import {
  CHALLAN_GST_RATES,
  CHALLAN_GST_TYPES,
  calculateChallanGst,
  calculateChallanItemsSummary,
  gstTypeLabel,
} from '../../utils/gst';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ConfirmDialog from '../../components/ConfirmDialog';
import DateBox from '../../components/DateBox';
import Input from '../../components/Input';
import PeriodFilter from '../../components/PeriodFilter';
import PrintSheet from '../../components/PrintSheet';
import Select from '../../components/Select';
import Table from '../../components/Table';
import { StatusBadge } from '../../components/PeriodFilter';

const emptyItem = (kind = 'cloth', quality = '') => ({ kind, quality, designNo: '', qty: '', rate: '' });

export default function ChallanTab({ prefillOrder, onPrefillUsed, onPrintingChange }) {
  const { state, currentUser, isAdmin, actions, selectors } = useStore();
  const partyMap = useMemo(() => new Map((state.parties || []).map((p) => [p.id, p])), [state.parties]);
  const orderMap = useMemo(() => new Map((state.orders || []).map((o) => [o.id, o])), [state.orders]);
  const brokerMap = useMemo(() => new Map((state.brokers || []).map((b) => [b.id, b])), [state.brokers]);

  const emptyForm = () => ({
    id: null,
    challanNo: '',
    date: getTodayString(),
    partyId: '',
    orderId: '',
    brokerId: '',
    items: [emptyItem('cloth', state.clothQualities?.[0] || '')],
    gstType: 'none',
    gstRate: '0',
    transportName: '',
    vehicleNo: '',
    lrNo: '',
    status: 'Issued',
    remarks: '',
  });
  const [form, setForm] = useState(emptyForm);
  const [customGstMode, setCustomGstMode] = useState(false);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filterParty, setFilterParty] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [openMenu, setOpenMenu] = useState(null);
  const [sheet, setSheet] = useState(null);

  useEffect(() => {
    if (!openMenu) return undefined;
    const close = () => setOpenMenu(null);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [openMenu]);

  // Mark Delivered on an order opens this form pre-filled
  useEffect(() => {
    if (!prefillOrder || !isAdmin) return;
    const delivered = selectors.selectOrderDelivered(state, prefillOrder);
    const remaining = Math.max(0, round2(Number(prefillOrder.requiredMeter || 0) - delivered));
    setError('');
    setForm({
      ...emptyForm(),
      partyId: prefillOrder.partyId,
      orderId: prefillOrder.id,
      brokerId: prefillOrder.brokerId || '',
      items: [
        {
          kind: prefillOrder.itemType === 'saree' ? 'saree' : 'cloth',
          quality: prefillOrder.quality,
          designNo: prefillOrder.designNo || '',
          qty: String(remaining || ''),
          rate: String(prefillOrder.rate ?? ''),
        },
      ],
    });
    onPrefillUsed?.();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillOrder]);

  const designList = useMemo(
    () => Array.from(new Set((state.sareeEntries || []).map((e) => e.designNo).filter(Boolean))),
    [state.sareeEntries]
  );
  const partyOrders = (state.orders || []).filter(
    (o) => o.partyId === form.partyId && ((o.status !== 'Delivered' && o.status !== 'Cancelled') || o.id === form.orderId)
  );

  const setItem = (i, patch) => setForm((f) => ({ ...f, items: f.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));

  const itemSummary = calculateChallanItemsSummary(form.items);
  const gstCalc = calculateChallanGst({
    basicAmount: itemSummary.basicAmount,
    gstType: form.gstType,
    gstRate: form.gstRate,
  });
  const qtyParts = [];
  if (itemSummary.totalMeters > 0) qtyParts.push(`${formatQty(itemSummary.totalMeters)} m`);
  if (itemSummary.totalPieces > 0) qtyParts.push(`${formatQty(itemSummary.totalPieces)} pcs`);
  const totalQtyLabel = qtyParts.join(' + ') || '0';
  const itemRates = form.items.map((it) => ({
    rate: round2(it.rate || 0),
    unit: it.kind === 'saree' ? 'pc' : 'm',
  }));
  const rateDisplay =
    itemRates.length === 0
      ? '₹0'
      : itemRates.every((r) => r.rate === itemRates[0].rate && r.unit === itemRates[0].unit)
      ? `${formatRupees(itemRates[0].rate)} / ${itemRates[0].unit}`
      : itemRates.map((r) => `${formatRupees(r.rate)}/${r.unit}`).join(', ');
  const gstPresetValue =
    form.gstType === 'none'
      ? '0'
      : customGstMode || !CHALLAN_GST_RATES.includes(Number(form.gstRate))
      ? 'custom'
      : String(Number(form.gstRate));

  const reset = () => {
    setForm(emptyForm());
    setCustomGstMode(false);
    setError('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    const res = actions.saveChallan(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    reset();
  };

  const edit = (c) => {
    setError('');
    const savedGstType = ['none', 'cgst_sgst', 'igst'].includes(c.gstType) ? c.gstType : 'none';
    const savedGstRate = savedGstType === 'none' ? '0' : String(c.gstRate ?? 0);
    setCustomGstMode(savedGstType !== 'none' && !CHALLAN_GST_RATES.includes(Number(savedGstRate)));
    setForm({
      id: c.id,
      challanNo: c.challanNo,
      date: c.date,
      partyId: c.partyId,
      orderId: c.orderId || '',
      brokerId: c.brokerId || '',
      items: (c.items || []).map((it) => ({ ...it, qty: String(it.qty), rate: String(it.rate ?? '') })),
      gstType: savedGstType,
      gstRate: savedGstRate,
      transportName: c.transportName || '',
      vehicleNo: c.vehicleNo || '',
      lrNo: c.lrNo || '',
      status: c.status || 'Issued',
      remarks: c.remarks || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const challans = useMemo(
    () =>
      selectors
        .selectChallans(state)
        .filter((c) => isDateInFilter(c.date, period, fromDate, toDate))
        .filter((c) => !filterParty || c.partyId === filterParty),
    [state, selectors, period, fromDate, toDate, filterParty]
  );

  const itemText = (it) =>
    it.kind === 'saree' ? `Saree ${it.designNo} ${it.quality}: ${formatQty(it.qty)} pcs` : `${it.quality}: ${formatQty(it.qty)} m`;

  const details = (c, rupee) => {
    const money = rupee ? formatRupees : formatRupeesPdf;
    return [
      ['Challan No', c.challanNo],
      ['Date', formatDateDisplay(c.date)],
      ['Party Name', c.party?.name || '-'],
      ['GST Number', c.party?.gst || 'Not Provided'],
      ['Order', c.orderId ? `Order of ${formatDateDisplay(orderMap.get(c.orderId)?.orderDate)}` : '-'],
      ['Broker', c.brokerName || '-'],
      ['Total Meters', `${formatQty(c.totalMeters)} m`],
      ['Total Pieces', `${formatQty(c.totalPieces)} pcs`],
      ...(isAdmin
        ? [
            ['Basic Amount', money(c.basicAmount ?? c.amount)],
            ['GST Type', gstTypeLabel(c.gstType)],
            ['GST Rate', `${formatQty(c.gstRate || 0)}%`],
            ['CGST', money(c.cgstAmount || 0)],
            ['SGST', money(c.sgstAmount || 0)],
            ['IGST', money(c.igstAmount || 0)],
            ['Total GST', money(c.totalGst || 0)],
            ['Final Grand Total', money(c.grandTotal ?? c.amount)],
          ]
        : []),
      ['Transport', c.transportName || '-'],
      ['Vehicle No', c.vehicleNo || '-'],
      ['LR No', c.lrNo || '-'],
      ['Issued By', c.issuedBy || '-'],
      ['Status', c.status],
      ['Remarks', c.remarks || '-'],
    ];
  };
  const itemHead = isAdmin ? ['Type', 'Design No', 'Quality', 'Qty', 'Rate', 'Amount'] : ['Type', 'Design No', 'Quality', 'Qty'];
  const itemRows = (c, rupee) => {
    const money = rupee ? formatRupees : formatRupeesPdf;
    return (c.items || []).map((it) => {
      const base = [it.kind === 'saree' ? 'Saree' : 'Cloth', it.designNo || '-', it.quality, `${formatQty(it.qty)} ${it.kind === 'saree' ? 'pcs' : 'm'}`];
      return isAdmin ? [...base, money(it.rate), money(Number(it.qty) * Number(it.rate || 0))] : base;
    });
  };

  const printChallan = (c) => {
    onPrintingChange?.(true);
    setSheet({ title: 'Delivery Challan', subtitle: `Challan No: ${c.challanNo}`, details: details(c, true), itemHead, itemRows: itemRows(c, true) });
  };
  const downloadChallanPdf = (c) => {
    exportBillPdf({
      title: 'Delivery Challan',
      subtitle: `Challan No: ${c.challanNo}`,
      details: details(c, false),
      itemHead,
      itemRows: itemRows(c, false),
      filename: `Challan-${c.challanNo}.pdf`,
    });
  };
  const toggleActionMenu = (row, buttonEl) => {
    if (openMenu?.row?.id === row.id) {
      setOpenMenu(null);
      return;
    }
    const rect = buttonEl.getBoundingClientRect();
    const estimatedHeight = isAdmin ? 172 : 92;
    const openUp = rect.bottom + estimatedHeight + 8 > window.innerHeight && rect.top > estimatedHeight + 8;
    const right = Math.max(8, window.innerWidth - rect.right);
    setOpenMenu({
      row,
      right,
      top: openUp ? undefined : rect.bottom + 4,
      bottom: openUp ? window.innerHeight - rect.top + 4 : undefined,
    });
  };
  const donePrinting = useCallback(() => {
    setSheet(null);
    onPrintingChange?.(false);
  }, [onPrintingChange]);

  const nextNo = form.id ? form.challanNo : nextNumber('CH', state.challans, 'challanNo');

  return (
    <>
      <PrintSheet sheet={sheet} onDone={donePrinting} />
      <div className={`space-y-4 ${sheet ? 'no-print' : ''}`}>
        {isAdmin && (
          <Card
            title={form.id ? `Edit Challan ${form.challanNo}` : 'New Challan'}
            subtitle={form.id ? 'Stock is re-adjusted when you update' : `Taka / Saree stock reduces when you save. Will be saved as ${nextNo}`}
            rightAction={
              form.id ? (
                <Button size="sm" variant="secondary" icon={X} onClick={reset}>
                  Cancel Edit
                </Button>
              ) : null
            }
          >
            <form id="challan-form" onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <DateBox label="Challan Date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                <Select
                  label="Party"
                  required
                  value={form.partyId}
                  onChange={(e) => setForm({ ...form, partyId: e.target.value, orderId: '' })}
                  placeholder="Choose party..."
                  options={(state.parties || []).map((p) => ({ value: p.id, label: p.name }))}
                />
                <Select
                  label="Order"
                  value={form.orderId}
                  onChange={(e) => {
                    const o = orderMap.get(e.target.value);
                    setForm({ ...form, orderId: e.target.value, brokerId: form.brokerId || o?.brokerId || '' });
                  }}
                  placeholder="No order (optional)"
                  options={partyOrders.map((o) => ({
                    value: o.id,
                    label: `${formatDateDisplay(o.orderDate)} • ${o.itemType === 'saree' ? `${o.designNo} ` : ''}${o.quality} • ${formatQty(o.requiredMeter)} ${o.itemType === 'saree' ? 'pcs' : 'm'}`,
                  }))}
                  helper={form.partyId ? 'Link to update the order delivery' : 'Choose a party first'}
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs sm:text-sm font-bold text-text-main">Items</div>
                {form.items.map((it, i) => (
                    <div key={i} className="p-2.5 rounded border border-border bg-bg space-y-2">
                      <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 items-start">
                        <Select
                          label="Type"
                          id={`ch-kind-${i}`}
                          value={it.kind}
                          onChange={(e) =>
                            setItem(i, {
                              kind: e.target.value,
                              designNo: '',
                              quality: (e.target.value === 'saree' ? state.sareeQualities : state.clothQualities)?.[0] || '',
                            })
                          }
                          placeholder=""
                          options={[
                            { value: 'cloth', label: 'Cloth (m)' },
                            { value: 'saree', label: 'Saree (pcs)' },
                          ]}
                        />
                        {it.kind === 'saree' ? (
                          <Input
                            label="Design No"
                            id={`ch-design-${i}`}
                            list="challan-designs"
                            value={it.designNo}
                            onChange={(e) => setItem(i, { designNo: e.target.value })}
                            placeholder="D-501"
                          />
                        ) : null}
                        <Select
                          label="Quality"
                          id={`ch-quality-${i}`}
                          className={`col-span-2 ${it.kind === 'saree' ? 'lg:col-span-1' : 'lg:col-span-2'}`}
                          value={it.quality}
                          onChange={(e) => setItem(i, { quality: e.target.value })}
                          placeholder="Choose..."
                          options={(it.kind === 'saree' ? state.sareeQualities : state.clothQualities) || []}
                        />
                        <Input
                          label={it.kind === 'saree' ? 'Pieces' : 'Meters'}
                          id={`ch-qty-${i}`}
                          type="number"
                          step={it.kind === 'saree' ? '1' : '0.01'}
                          min="0"
                          value={it.qty}
                          onChange={(e) => setItem(i, { qty: e.target.value })}
                          placeholder="0"
                        />
                        <Input
                          label={`Rate / ${it.kind === 'saree' ? 'piece' : 'meter'}`}
                          id={`ch-rate-${i}`}
                          type="number"
                          step="0.01"
                          min="0"
                          value={it.rate}
                          onChange={(e) => setItem(i, { rate: e.target.value })}
                          placeholder="0"
                          helper={formatRupees(Number(it.qty || 0) * Number(it.rate || 0))}
                        />
                        <div className="flex lg:pt-6">
                          {form.items.length > 1 && (
                            <Button
                              size="sm"
                              variant="outlineDanger"
                              icon={Trash2}
                              className="w-full min-h-[36px]"
                              onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, j) => j !== i) }))}
                            >
                              Remove row
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                ))}
                <datalist id="challan-designs">
                  {designList.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
                <Button
                  size="sm"
                  variant="soft"
                  icon={Plus}
                  onClick={() => setForm((f) => ({ ...f, items: [...f.items, emptyItem('cloth', state.clothQualities?.[0] || '')] }))}
                >
                  Add another item
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input label="Total Meters" readOnly value={`${formatQty(itemSummary.totalMeters)} m`} />
                <Input label="Total Pieces" readOnly value={`${formatQty(itemSummary.totalPieces)} pcs`} />
                <Input label="Basic Amount" readOnly value={formatRupees(itemSummary.basicAmount)} inputClassName="text-primary" helper="Automatic = Qty × Rate" />
              </div>

              {/* GST Options & Calculation Section */}
              <div className="p-3 rounded-card border border-border bg-bg space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Select
                    label="GST Type"
                    value={form.gstType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      if (nextType === 'none') setCustomGstMode(false);
                      setForm((f) => ({
                        ...f,
                        gstType: nextType,
                        gstRate: nextType === 'none' ? '0' : Number(f.gstRate) > 0 ? f.gstRate : '5',
                      }));
                    }}
                    placeholder=""
                    options={CHALLAN_GST_TYPES}
                  />
                  <Select
                    label="GST Rate"
                    disabled={form.gstType === 'none'}
                    value={gstPresetValue}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'custom') {
                        setCustomGstMode(true);
                        return;
                      }
                      setCustomGstMode(false);
                      setForm((f) => ({ ...f, gstRate: val }));
                    }}
                    placeholder=""
                    options={
                      form.gstType === 'none'
                        ? [{ value: '0', label: '0% (No GST)' }]
                        : [
                            ...CHALLAN_GST_RATES.map((r) => ({ value: String(r), label: `${r}%` })),
                            { value: 'custom', label: 'Custom %' },
                          ]
                    }
                  />
                  <Input
                    label="GST Percentage (%)"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    disabled={form.gstType === 'none'}
                    value={form.gstType === 'none' ? '0' : form.gstRate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomGstMode(!CHALLAN_GST_RATES.includes(Number(val)));
                      setForm((f) => ({ ...f, gstRate: val }));
                    }}
                    placeholder="0"
                    helper={form.gstType === 'none' ? 'Choose CGST + SGST or IGST to enable GST' : 'Preset or custom %'}
                  />
                </div>

                <div className="bg-surface border border-border rounded p-2.5 space-y-2">
                  <div className="text-xs sm:text-sm font-extrabold text-primary">GST Calculation Summary</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs sm:text-sm">
                    <div className="bg-bg border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">Total Quantity</div>
                      <div className="font-extrabold text-text-main mt-0.5">{totalQtyLabel}</div>
                    </div>
                    <div className="bg-bg border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">Rate</div>
                      <div className="font-extrabold text-text-main mt-0.5 truncate" title={rateDisplay}>{rateDisplay}</div>
                    </div>
                    <div className="bg-bg border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">Basic Amount</div>
                      <div className="font-extrabold text-text-main mt-0.5">{formatRupees(gstCalc.basicAmount)}</div>
                    </div>
                    <div className="bg-bg border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">GST Type</div>
                      <div className="font-extrabold text-text-main mt-0.5">{gstTypeLabel(gstCalc.gstType)}</div>
                    </div>
                    <div className="bg-bg border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">GST Percentage</div>
                      <div className="font-extrabold text-text-main mt-0.5">{formatQty(gstCalc.gstRate)}%</div>
                    </div>
                    <div className="bg-bg border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">
                        CGST Amount{gstCalc.gstType === 'cgst_sgst' ? ` (${formatQty(round2(gstCalc.gstRate / 2))}%)` : ''}
                      </div>
                      <div className="font-extrabold text-text-main mt-0.5">{formatRupees(gstCalc.cgstAmount)}</div>
                    </div>
                    <div className="bg-bg border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">
                        SGST Amount{gstCalc.gstType === 'cgst_sgst' ? ` (${formatQty(round2(gstCalc.gstRate / 2))}%)` : ''}
                      </div>
                      <div className="font-extrabold text-text-main mt-0.5">{formatRupees(gstCalc.sgstAmount)}</div>
                    </div>
                    <div className="bg-bg border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">
                        IGST Amount{gstCalc.gstType === 'igst' ? ` (${formatQty(gstCalc.gstRate)}%)` : ''}
                      </div>
                      <div className="font-extrabold text-text-main mt-0.5">{formatRupees(gstCalc.igstAmount)}</div>
                    </div>
                    <div className="bg-bg border border-border rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-text-muted">Total GST</div>
                      <div className="font-extrabold text-text-main mt-0.5">{formatRupees(gstCalc.totalGst)}</div>
                    </div>
                    <div className="bg-primary-light border border-primary rounded px-2.5 py-1.5">
                      <div className="text-xs font-bold text-primary">Final Grand Total</div>
                      <div className="text-base sm:text-lg font-extrabold text-primary mt-0.5">{formatRupees(gstCalc.grandTotal)}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input label="Transport Name" value={form.transportName} onChange={(e) => setForm({ ...form, transportName: e.target.value })} placeholder="Optional" />
                <Input label="Vehicle No" value={form.vehicleNo} onChange={(e) => setForm({ ...form, vehicleNo: e.target.value.toUpperCase() })} placeholder="GJ05AB1234" />
                <Input label="LR No" value={form.lrNo} onChange={(e) => setForm({ ...form, lrNo: e.target.value })} placeholder="Optional" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <Select
                  label="Broker"
                  value={form.brokerId}
                  onChange={(e) => setForm({ ...form, brokerId: e.target.value })}
                  placeholder="No broker"
                  options={(state.brokers || []).filter((b) => b.status !== 'Inactive' || b.id === form.brokerId).map((b) => ({ value: b.id, label: `${b.name} (${b.commissionPct}%)` }))}
                />
                <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} placeholder="" options={['Issued', 'Delivered']} />
                <Input label="Issued By" readOnly value={form.id ? (state.challans || []).find((c) => c.id === form.id)?.issuedBy || '' : currentUser?.name || ''} />
                <Input label="Remarks" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional" />
              </div>

              {error && (
                <div role="alert" className="p-3 rounded border border-danger bg-bg text-danger text-sm font-bold flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <Button type="submit" icon={Save} className="w-full sm:w-auto sm:min-w-[170px]">
                {form.id ? 'Update Challan' : 'Save Challan'}
              </Button>
            </form>
          </Card>
        )}

        <Card title="Challan History" subtitle={isAdmin ? 'Edit or remove a challan and stock corrects itself' : 'All challans (view only)'}>
          <div className="space-y-3">
            <div className="flex flex-wrap items-end gap-2.5 bg-bg p-2.5 rounded border border-border">
              <PeriodFilter value={period} onChange={setPeriod} fromDate={fromDate} toDate={toDate} onFromChange={setFromDate} onToChange={setToDate} />
              <Select
                label="Party"
                className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
                value={filterParty}
                onChange={(e) => setFilterParty(e.target.value)}
                placeholder="All Parties"
                options={(state.parties || []).map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
            <Table
              columns={[
                { key: 'challanNo', label: 'Challan No', render: (r) => <span className="font-extrabold whitespace-nowrap">{r.challanNo}</span> },
                { key: 'date', label: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDateDisplay(r.date)}</span> },
                { key: 'partyName', label: 'Party', render: (r) => <span className="inline-block min-w-[120px]">{r.partyName}</span> },
                { key: 'items', label: 'Items', render: (r) => <div className="space-y-0.5">{(r.items || []).map((it, i) => <div key={i}>{itemText(it)}</div>)}</div> },
                { key: 'totals', label: 'Total', align: 'right', render: (r) => <div className="whitespace-nowrap">{r.totalMeters > 0 && <div>{formatQty(r.totalMeters)} m</div>}{r.totalPieces > 0 && <div>{formatQty(r.totalPieces)} pcs</div>}</div> },
                ...(isAdmin
                  ? [
                      {
                        key: 'amount',
                        label: 'Final Amount',
                        align: 'right',
                        render: (r) => <span className="font-extrabold text-primary whitespace-nowrap">{formatRupees(r.grandTotal ?? r.amount)}</span>,
                      },
                    ]
                  : []),
                { key: 'transportName', label: 'Transport', render: (r) => r.transportName || '-' },
                { key: 'status', label: 'Status', render: (r) => <StatusBadge text={r.status} tone={r.status === 'Delivered' ? 'success' : 'info'} /> },
                {
                  key: 'actions',
                  label: 'Actions',
                  align: 'center',
                  render: (r) => {
                    const isOpen = openMenu?.row?.id === r.id;
                    return (
                      <Button
                        size="sm"
                        variant={isOpen ? 'primary' : 'secondary'}
                        rightIcon={ChevronDown}
                        aria-haspopup="menu"
                        aria-expanded={isOpen}
                        onClick={(e) => toggleActionMenu(r, e.currentTarget)}
                      >
                        Actions
                      </Button>
                    );
                  },
                },
              ]}
              data={challans}
              emptyMessage="No challans found."
              emptyActionLabel={isAdmin ? 'Make first challan' : undefined}
              onEmptyAction={isAdmin ? () => document.getElementById('challan-form')?.scrollIntoView({ behavior: 'smooth' }) : undefined}
            />
          </div>
        </Card>

        {openMenu?.row && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
            <div
              role="menu"
              aria-label={`Actions for challan ${openMenu.row.challanNo}`}
              style={{ top: openMenu.top, bottom: openMenu.bottom, right: openMenu.right }}
              className="fixed z-50 w-36 rounded-card border border-border bg-surface py-1 shadow-card"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const row = openMenu.row;
                  setOpenMenu(null);
                  printChallan(row);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs sm:text-sm font-semibold text-text-main hover:bg-bg transition-colors"
              >
                <Printer className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                <span>Print</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const row = openMenu.row;
                  setOpenMenu(null);
                  downloadChallanPdf(row);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs sm:text-sm font-semibold text-text-main hover:bg-bg transition-colors"
              >
                <FileDown className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                <span>PDF</span>
              </button>
              {isAdmin && (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const row = openMenu.row;
                      setOpenMenu(null);
                      edit(row);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs sm:text-sm font-semibold text-text-main hover:bg-bg transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                    <span>Edit</span>
                  </button>
                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const row = openMenu.row;
                      setOpenMenu(null);
                      setDeleteTarget(row);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs sm:text-sm font-semibold text-danger hover:bg-danger/10 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-danger flex-shrink-0" />
                    <span>Remove</span>
                  </button>
                </>
              )}
            </div>
          </>
        )}

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          message={deleteTarget ? `Remove challan ${deleteTarget.challanNo}? Its stock will come back and the order delivery will change.` : undefined}
          onConfirm={() => {
            if (deleteTarget) actions.deleteChallan(deleteTarget.id);
          }}
        />
      </div>
    </>
  );
}
