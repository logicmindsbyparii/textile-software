import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Edit3, FileDown, Plus, Printer, Save, Trash2, X } from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, getTodayString, isDateInFilter } from '../../utils/dateUtils';
import { formatQty, formatRupees, formatRupeesPdf, round2 } from '../../utils/formatters';
import { nextNumber } from '../../utils/numbering';
import { exportBillPdf } from '../../utils/exportPdf';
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
    transportName: '',
    vehicleNo: '',
    lrNo: '',
    status: 'Issued',
    remarks: '',
  });
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filterParty, setFilterParty] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [sheet, setSheet] = useState(null);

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

  const stock = useMemo(() => selectors.selectAvailableStock(state, form.id), [state, form.id, selectors]);
  const designList = useMemo(
    () => Array.from(new Set((state.sareeEntries || []).map((e) => e.designNo).filter(Boolean))),
    [state.sareeEntries]
  );
  const partyOrders = (state.orders || []).filter(
    (o) => o.partyId === form.partyId && ((o.status !== 'Delivered' && o.status !== 'Cancelled') || o.id === form.orderId)
  );

  const setItem = (i, patch) => setForm((f) => ({ ...f, items: f.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));
  const availableFor = (it) =>
    it.kind === 'saree' ? stock.saree.get(`${String(it.designNo).trim()}__${it.quality}`) || 0 : stock.cloth.get(it.quality) || 0;

  const totals = {
    meters: round2(form.items.filter((i) => i.kind === 'cloth').reduce((s, i) => s + Number(i.qty || 0), 0)),
    pieces: round2(form.items.filter((i) => i.kind === 'saree').reduce((s, i) => s + Number(i.qty || 0), 0)),
    amount: round2(form.items.reduce((s, i) => s + Number(i.qty || 0) * Number(i.rate || 0), 0)),
  };

  const reset = () => {
    setForm(emptyForm());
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
    setForm({
      id: c.id,
      challanNo: c.challanNo,
      date: c.date,
      partyId: c.partyId,
      orderId: c.orderId || '',
      brokerId: c.brokerId || '',
      items: (c.items || []).map((it) => ({ ...it, qty: String(it.qty), rate: String(it.rate ?? '') })),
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
      ...(isAdmin ? [['Amount', money(c.amount)]] : []),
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
  const donePrinting = useCallback(() => {
    setSheet(null);
    onPrintingChange?.(false);
  }, [onPrintingChange]);

  const nextNo = form.id ? form.challanNo : nextNumber('CH', state.challans, 'challanNo');

  return (
    <>
      <PrintSheet sheet={sheet} onDone={donePrinting} />
      <div className={`space-y-6 ${sheet ? 'no-print' : ''}`}>
        {isAdmin && (
          <Card
            title={form.id ? `Edit Challan ${form.challanNo}` : 'New Challan'}
            subtitle={form.id ? 'Stock is re-adjusted when you update' : `Taka / Saree stock reduces when you save. Will be saved as ${nextNo}`}
            rightAction={
              form.id ? (
                <Button variant="secondary" icon={X} onClick={reset}>
                  Cancel Edit
                </Button>
              ) : null
            }
          >
            <form id="challan-form" onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

              <div className="space-y-3">
                <div className="text-base font-bold text-text-main">Items</div>
                {form.items.map((it, i) => {
                  const available = availableFor(it);
                  const over = Number(it.qty || 0) > available;
                  const unit = it.kind === 'saree' ? 'pcs' : 'm';
                  return (
                    <div key={i} className="p-3 rounded border-2 border-border bg-bg space-y-3">
                      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 items-start">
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
                        ) : (
                          <div className="hidden lg:block" />
                        )}
                        <Select
                          label="Quality"
                          id={`ch-quality-${i}`}
                          className="col-span-2 lg:col-span-1"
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
                          error={over ? `Only ${formatQty(available)} ${unit} in stock` : undefined}
                          helper={`In stock: ${formatQty(available)} ${unit}`}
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
                        <div className="flex lg:pt-7">
                          {form.items.length > 1 && (
                            <Button
                              variant="outlineDanger"
                              icon={Trash2}
                              className="w-full min-h-[44px]"
                              onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, j) => j !== i) }))}
                            >
                              Remove row
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <datalist id="challan-designs">
                  {designList.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
                <Button
                  variant="soft"
                  icon={Plus}
                  onClick={() => setForm((f) => ({ ...f, items: [...f.items, emptyItem('cloth', state.clothQualities?.[0] || '')] }))}
                >
                  Add another item
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input label="Total Meters" readOnly value={`${formatQty(totals.meters)} m`} />
                <Input label="Total Pieces" readOnly value={`${formatQty(totals.pieces)} pcs`} />
                <Input label="Amount" readOnly value={formatRupees(totals.amount)} inputClassName="text-primary" helper="Automatic = Qty × Rate" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input label="Transport Name" value={form.transportName} onChange={(e) => setForm({ ...form, transportName: e.target.value })} placeholder="Optional" />
                <Input label="Vehicle No" value={form.vehicleNo} onChange={(e) => setForm({ ...form, vehicleNo: e.target.value.toUpperCase() })} placeholder="GJ05AB1234" />
                <Input label="LR No" value={form.lrNo} onChange={(e) => setForm({ ...form, lrNo: e.target.value })} placeholder="Optional" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                <div role="alert" className="p-4 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2.5">
                  <AlertCircle className="w-6 h-6 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <Button type="submit" icon={Save} className="w-full sm:w-auto sm:min-w-[200px]">
                {form.id ? 'Update Challan' : 'Save Challan'}
              </Button>
            </form>
          </Card>
        )}

        <Card title="Challan History" subtitle={isAdmin ? 'Edit or remove a challan and stock corrects itself' : 'All challans (view only)'}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-3 bg-bg p-3 rounded border border-border">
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
                { key: 'challanNo', label: 'Challan No', render: (r) => <span className="font-extrabold">{r.challanNo}</span> },
                { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                { key: 'partyName', label: 'Party' },
                { key: 'items', label: 'Items', render: (r) => <div className="space-y-0.5">{(r.items || []).map((it, i) => <div key={i}>{itemText(it)}</div>)}</div> },
                { key: 'totals', label: 'Total', align: 'right', render: (r) => <div className="whitespace-nowrap">{r.totalMeters > 0 && <div>{formatQty(r.totalMeters)} m</div>}{r.totalPieces > 0 && <div>{formatQty(r.totalPieces)} pcs</div>}</div> },
                ...(isAdmin ? [{ key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.amount)}</span> }] : []),
                { key: 'vehicle', label: 'Transport', render: (r) => [r.transportName, r.vehicleNo, r.lrNo && `LR ${r.lrNo}`].filter(Boolean).join(' • ') || '-' },
                { key: 'status', label: 'Status', render: (r) => <StatusBadge text={r.status} tone={r.status === 'Delivered' ? 'success' : 'info'} /> },
                {
                  key: 'actions',
                  label: 'Actions',
                  align: 'center',
                  render: (r) => (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button variant="secondary" icon={Printer} className="px-3 min-h-[38px]" onClick={() => printChallan(r)}>
                        Print
                      </Button>
                      <Button
                        variant="soft"
                        icon={FileDown}
                        className="px-3 min-h-[38px]"
                        onClick={() =>
                          exportBillPdf({
                            title: 'Delivery Challan',
                            subtitle: `Challan No: ${r.challanNo}`,
                            details: details(r, false),
                            itemHead,
                            itemRows: itemRows(r, false),
                            filename: `Challan-${r.challanNo}.pdf`,
                          })
                        }
                      >
                        PDF
                      </Button>
                      {isAdmin && (
                        <>
                          <Button variant="secondary" icon={Edit3} className="px-3 min-h-[38px]" onClick={() => edit(r)}>
                            Edit
                          </Button>
                          <Button variant="outlineDanger" icon={Trash2} className="px-3 min-h-[38px]" onClick={() => setDeleteTarget(r)}>
                            Remove
                          </Button>
                        </>
                      )}
                    </div>
                  ),
                },
              ]}
              data={challans}
              emptyMessage="No challans found."
              emptyActionLabel={isAdmin ? 'Make first challan' : undefined}
              onEmptyAction={isAdmin ? () => document.getElementById('challan-form')?.scrollIntoView({ behavior: 'smooth' }) : undefined}
            />
          </div>
        </Card>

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
