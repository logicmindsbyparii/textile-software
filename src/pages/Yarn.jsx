import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Boxes,
  Edit3,
  FileDown,
  FileText,
  Package,
  Plus,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import { canSupervisorEditDate } from '../store/actions';
import { isYarnBillOverdue } from '../store/selectors';
import { addDays, formatDateDisplay, getTodayString, isDateInFilter } from '../utils/dateUtils';
import { formatQty, formatRupees, round2 } from '../utils/formatters';
import { validateGst } from '../utils/gst';
import { nextNumber } from '../utils/numbering';
import { exportYarnBillPdf } from '../utils/exportPdf';
import Button from '../components/Button';
import Card from '../components/Card';
import ConfirmDialog from '../components/ConfirmDialog';
import DateBox from '../components/DateBox';
import HelpButton from '../components/HelpButton';
import Input from '../components/Input';
import Modal from '../components/Modal';
import PrintHeader from '../components/PrintHeader';
import Select from '../components/Select';
import Table from '../components/Table';
import Tabs from '../components/Tabs';

export default function Yarn() {
  const { state, currentUser, isAdmin, actions, computed } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const readTab = (t) => (t === 'stock' ? 'stock' : 'bill');
  const [activeTab, setActiveTab] = useState(readTab(searchParams.get('tab')));

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab) setActiveTab(readTab(paramTab));
  }, [searchParams]);

  const today = getTodayString();
  const minDate = isAdmin
    ? undefined
    : addDays(today, -Number(state.settings?.supervisorBackdateDays ?? 2));

  const sellers = useMemo(
    () => (state.parties || []).filter((p) => p.type === 'seller'),
    [state.parties]
  );
  const partyMap = useMemo(
    () => new Map((state.parties || []).map((p) => [p.id, p])),
    [state.parties]
  );

  const emptyForm = () => ({
    id: null,
    billNo: '',
    partyId: '',
    date: getTodayString(),
    billNumber: '',
    dueDate: '',
    quality: state.yarnQualities?.[0] || '',
    kg: '',
    rate: '',
    paid: '',
    remarks: '',
  });

  const [form, setForm] = useState(() => emptyForm());
  const [formError, setFormError] = useState('');

  const [showNewQuality, setShowNewQuality] = useState(false);
  const [newQualityName, setNewQualityName] = useState('');

  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [partyForm, setPartyForm] = useState({ name: '', mobile: '', gst: '', city: '' });
  const [partyError, setPartyError] = useState('');

  const [periodFilter, setPeriodFilter] = useState('all');
  const [filterPartyId, setFilterPartyId] = useState('');
  const [filterQuality, setFilterQuality] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [printBill, setPrintBill] = useState(null);

  // Print one bill: show only the bill sheet while printing
  useEffect(() => {
    if (!printBill) return undefined;
    const done = () => setPrintBill(null);
    window.addEventListener('afterprint', done);
    const timer = setTimeout(() => window.print(), 150);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', done);
    };
  }, [printBill]);

  const gstCheck = validateGst(partyForm.gst);
  const autoTotal = round2(Number(form.kg || 0) * Number(form.rate || 0));
  const autoBalance = round2(autoTotal - Number(form.paid || 0));
  const nextBillNo = form.id ? form.billNo : nextNumber('YB', [...(state.yarnPurchases || []), ...(state.archivedYarnSales || [])]);

  const stockForQuality = computed.yarnStock.rows.find((r) => r.quality === form.quality);

  const handleSaveYarn = (e) => {
    e.preventDefault();
    setFormError('');
    const res = actions.saveYarnPurchase(form);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setForm(emptyForm());
  };

  const handleEditEntry = (row) => {
    setFormError('');
    setForm({
      id: row.id,
      billNo: row.billNo,
      partyId: row.partyId,
      date: row.date,
      billNumber: row.billNumber || '',
      dueDate: row.dueDate || '',
      quality: row.quality,
      kg: String(row.kg),
      rate: String(row.rate),
      paid: String(row.paid || ''),
      remarks: row.remarks || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddInlineQuality = () => {
    const res = actions.addYarnQuality(newQualityName);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setForm((prev) => ({ ...prev, quality: res.value }));
    setNewQualityName('');
    setShowNewQuality(false);
    setFormError('');
  };

  const handleSaveNewParty = (e) => {
    e.preventDefault();
    setPartyError('');
    const res = actions.saveParty({ ...partyForm, type: 'seller' });
    if (!res.ok) {
      setPartyError(res.error);
      return;
    }
    setForm((prev) => ({ ...prev, partyId: res.id }));
    setPartyForm({ name: '', mobile: '', gst: '', city: '' });
    setPartyModalOpen(false);
  };

  const filteredBills = useMemo(() => {
    return (state.yarnPurchases || [])
      .filter((item) => {
        if (!isDateInFilter(item.date, periodFilter)) return false;
        if (filterPartyId && item.partyId !== filterPartyId) return false;
        if (filterQuality && item.quality !== filterQuality) return false;
        return true;
      })
      .sort(
        (a, b) =>
          (b.date || '').localeCompare(a.date || '') || String(b.billNo).localeCompare(String(a.billNo))
      )
      .map((item) => {
        const party = partyMap.get(item.partyId);
        return {
          ...item,
          partyName: party?.name || 'Unknown Party',
          gst: party?.gst || '-',
        };
      });
  }, [state.yarnPurchases, periodFilter, filterPartyId, filterQuality, partyMap]);

  const historyColumns = useMemo(() => {
    const cols = [
      { key: 'billNo', label: 'Bill No', render: (r) => <span className="font-extrabold whitespace-nowrap">{r.billNo}</span> },
      { key: 'date', label: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDateDisplay(r.date)}</span> },
      { key: 'partyName', label: 'Party', render: (r) => <span className="inline-block min-w-[130px]">{r.partyName}</span> },
      { key: 'gst', label: 'GST No', render: (r) => <span className="whitespace-nowrap">{r.gst || '-'}</span> },
      { key: 'quality', label: 'Quality', render: (r) => <span className="whitespace-nowrap">{r.quality}</span> },
      {
        key: 'kg',
        label: 'KG',
        align: 'right',
        render: (r) => <span className="font-bold whitespace-nowrap">{formatQty(r.kg)} KG</span>,
      },
    ];

    if (isAdmin) {
      cols.push(
        { key: 'rate', label: 'Rate', align: 'right', render: (r) => <span className="whitespace-nowrap">{formatRupees(r.rate)}</span> },
        {
          key: 'total',
          label: 'Total',
          align: 'right',
          render: (r) => <span className="font-bold whitespace-nowrap">{formatRupees(r.total)}</span>,
        },
        { key: 'paid', label: 'Paid', align: 'right', render: (r) => <span className="whitespace-nowrap">{formatRupees(r.paid)}</span> },
        {
          key: 'balance',
          label: 'Balance',
          align: 'right',
          render: (r) => (
            <div className="flex flex-col items-end gap-0.5 whitespace-nowrap">
              <span className={r.balance > 0 ? 'font-bold text-danger' : 'font-bold text-success'}>
                {formatRupees(r.balance)}
              </span>
              {isYarnBillOverdue(r, today) && (
                <span className="inline-block px-1.5 py-0 rounded text-xs font-extrabold border border-danger text-danger bg-bg">
                  Overdue
                </span>
              )}
            </div>
          ),
        }
      );
    } else {
      cols.push({ key: 'remarks', label: 'Remarks', render: (r) => r.remarks || '-' });
    }

    cols.push({
      key: 'actions',
      label: 'Actions',
      align: 'center',
      render: (r) => {
        const dateAllowed = canSupervisorEditDate(r.date, currentUser, state.settings).allowed;
        return (
          <div className="flex items-center justify-center gap-1 whitespace-nowrap">
            {isAdmin && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Printer}
                  onClick={() => setPrintBill(r)}
                >
                  Print Bill
                </Button>
                <Button
                  size="sm"
                  variant="soft"
                  icon={FileDown}
                  onClick={() => exportYarnBillPdf({ bill: r, party: partyMap.get(r.partyId) })}
                >
                  PDF
                </Button>
              </>
            )}
            {dateAllowed && (
              <Button
                size="sm"
                variant="secondary"
                icon={Edit3}
                onClick={() => handleEditEntry(r)}
              >
                Edit
              </Button>
            )}
            {isAdmin && (
              <Button
                size="sm"
                variant="outlineDanger"
                icon={Trash2}
                onClick={() => setDeleteTarget(r)}
              >
                Remove
              </Button>
            )}
          </div>
        );
      },
    });

    return cols;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, currentUser, state.settings, partyMap, today]);

  const printParty = printBill ? partyMap.get(printBill.partyId) : null;
  const partyOptions = sellers.map((s) => ({
    value: s.id,
    label: `${s.name}${s.city ? ` (${s.city})` : ''}`,
  }));

  return (
    <>
      {/* Printable single bill (only visible while printing a bill) */}
      {printBill && (
        <div className="print-only">
          <PrintHeader
            title="Yarn Purchase Bill"
            subtitle={`Bill No: ${printBill.billNo}`}
          />
          <table className="w-full border-collapse text-base">
            <tbody>
              {[
                ['Bill No', printBill.billNo],
                ['Date', formatDateDisplay(printBill.date)],
                ['Party Name', printParty?.name || '-'],
                ['GST Number', printParty?.gst || 'Not Provided'],
                ['Party Bill No', printBill.billNumber || '-'],
                ['Yarn Quality', printBill.quality],
                ['Quantity', `${formatQty(printBill.kg)} KG`],
                ['Rate per KG', formatRupees(printBill.rate)],
                ['Total Amount', formatRupees(printBill.total)],
                ['Paid Amount', formatRupees(printBill.paid)],
                ['Balance', formatRupees(printBill.balance)],
                ['Due Date', printBill.dueDate ? formatDateDisplay(printBill.dueDate) : '-'],
                ['Remarks', printBill.remarks || '-'],
              ].map(([k, v]) => (
                <tr key={k} className="border border-border">
                  <td className="px-4 py-2.5 font-bold w-1/3 bg-table-header">{k}</td>
                  <td className="px-4 py-2.5 font-semibold">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={`space-y-4 ${printBill ? 'no-print' : ''}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-text-main">Yarn</h1>
            <p className="text-sm font-medium text-text-muted mt-0.5">
              Save yarn purchase bills and check available yarn stock per quality
            </p>
          </div>
          <HelpButton
            title="Yarn Page Help"
            lines={
              activeTab === 'bill'
                ? [
                    '1. Fill the form for every yarn you buy. Yarn stock increases automatically.',
                    '2. Every saved bill gets its own Bill No automatically (like YB-0001).',
                    '3. Due Date is optional. If money is still pending after the due date, the bill shows "Overdue".',
                    '4. Admin can tap "Print Bill" or "PDF" on any bill in the list below.',
                  ]
                : [
                    '1. Available KG = total KG bought, for each yarn quality.',
                    '2. Qualities with less than 50 KG show "Low stock" in orange.',
                    '3. The table below shows how much yarn was bought from each party.',
                  ]
            }
          />
        </div>

        <Tabs
          tabs={[
            { id: 'bill', label: 'Yarn Bill', icon: FileText },
            {
              id: 'stock',
              label: 'Yarn Stock',
              icon: Boxes,
              badge: `${formatQty(computed.yarnStock.totalAvailableKg)} KG`,
            },
          ]}
          activeTab={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            setSearchParams({ tab });
          }}
        />

        {activeTab === 'bill' && (
          <div className="space-y-4">
            <Card
              title={form.id ? `Edit Yarn Bill ${form.billNo}` : 'New Yarn Bill'}
              subtitle={
                form.id ? 'Change the details and tap Update' : `This bill will be saved as ${nextBillNo}`
              }
              rightAction={
                form.id ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={X}
                    onClick={() => {
                      setForm(emptyForm());
                      setFormError('');
                    }}
                  >
                    Cancel Edit
                  </Button>
                ) : null
              }
            >
              <form id="yarn-form" onSubmit={handleSaveYarn} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div className="md:col-span-2">
                    <Select
                      label="Party (Yarn Seller)"
                      required
                      value={form.partyId}
                      onChange={(e) => setForm({ ...form, partyId: e.target.value })}
                      placeholder="Choose yarn seller..."
                      options={partyOptions}
                      helper="Who did you buy the yarn from?"
                    />
                  </div>
                  <div className="pb-0 md:pb-5">
                    <Button
                      type="button"
                      variant="soft"
                      icon={Plus}
                      fullWidth
                      onClick={() => {
                        setPartyError('');
                        setPartyModalOpen(true);
                      }}
                    >
                      Add new party
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <DateBox
                    label="Bill Date"
                    required
                    value={form.date}
                    min={minDate}
                    max={today}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                  <Input
                    label="Party Bill Number"
                    value={form.billNumber}
                    onChange={(e) => setForm({ ...form, billNumber: e.target.value })}
                    placeholder="Optional"
                    helper="Number printed on the party's bill (optional)"
                  />
                  <div className="flex flex-col gap-1">
                    <Select
                      label="Yarn Quality"
                      required
                      value={form.quality}
                      onChange={(e) => setForm({ ...form, quality: e.target.value })}
                      placeholder="Choose quality..."
                      options={state.yarnQualities || []}
                      helper={stockForQuality ? `Available now: ${formatQty(stockForQuality.availableKg)} KG` : undefined}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewQuality((v) => !v)}
                      className="text-left text-xs font-bold text-primary hover:underline cursor-pointer"
                    >
                      + Add new quality
                    </button>
                  </div>
                </div>

                {showNewQuality && (
                  <div className="p-3 rounded border border-primary bg-primary-light flex flex-wrap items-end gap-2.5">
                    <Input
                      label="New Yarn Quality Name"
                      className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
                      value={newQualityName}
                      onChange={(e) => setNewQualityName(e.target.value)}
                      placeholder="Example: 80s Cotton"
                    />
                    <Button size="sm" type="button" icon={Plus} onClick={handleAddInlineQuality}>
                      Add Quality
                    </Button>
                    <Button size="sm" type="button" variant="secondary" icon={X} onClick={() => setShowNewQuality(false)}>
                      Cancel
                    </Button>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Input
                    label="Quantity (KG)"
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.kg}
                    onChange={(e) => setForm({ ...form, kg: e.target.value })}
                    placeholder="0"
                    helper="Total weight of yarn in KG"
                  />
                  {isAdmin && (
                    <>
                      <Input
                        label="Rate per KG (₹)"
                        required
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.rate}
                        onChange={(e) => setForm({ ...form, rate: e.target.value })}
                        placeholder="0"
                        helper="Price per 1 KG in rupees"
                      />
                      <Input
                        label="Total Amount"
                        readOnly
                        value={formatRupees(autoTotal)}
                        inputClassName="text-base text-primary"
                        helper="Automatic = KG × Rate"
                      />
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {isAdmin && (
                    <>
                      <Input
                        label="Paid Amount (₹)"
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.paid}
                        onChange={(e) => setForm({ ...form, paid: e.target.value })}
                        placeholder="0"
                        helper="Leave empty if paid later"
                      />
                      <Input
                        label="Balance"
                        readOnly
                        value={formatRupees(autoBalance)}
                        inputClassName={autoBalance > 0 ? 'text-base text-danger' : 'text-base text-success'}
                        helper="Automatic = Total − Paid"
                      />
                    </>
                  )}
                  <DateBox
                    label="Due Date"
                    value={form.dueDate}
                    min={form.date}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    helper="Optional: last date for payment"
                  />
                </div>

                <Input
                  label="Remarks"
                  value={form.remarks}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  placeholder="Optional note..."
                  helper="Any note about cones or delivery"
                />

                {formError && (
                  <div
                    role="alert"
                    className="p-3 rounded border border-danger bg-bg text-danger text-sm font-bold flex items-center gap-2"
                  >
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button type="submit" icon={Save} className="w-full sm:w-auto sm:min-w-[170px]">
                    {form.id ? 'Update Bill' : 'Save Bill'}
                  </Button>
                  {form.id && (
                    <Button
                      type="button"
                      variant="secondary"
                      icon={X}
                      onClick={() => {
                        setForm(emptyForm());
                        setFormError('');
                      }}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            </Card>

            <Card title="Yarn Bills" subtitle="All yarn purchase bills with automatic balances">
              <div className="space-y-3">
                <div className="flex flex-wrap items-end gap-2.5 bg-bg p-3 rounded border border-border">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'today', label: 'Today' },
                      { id: 'week', label: 'This Week' },
                      { id: 'month', label: 'This Month' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPeriodFilter(p.id)}
                        className={`min-h-[32px] px-3 rounded border text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                          periodFilter === p.id
                            ? 'bg-primary text-surface border-primary'
                            : 'bg-surface text-text-main border-border hover:border-primary'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <Select
                    label="Filter by Party"
                    className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
                    value={filterPartyId}
                    onChange={(e) => setFilterPartyId(e.target.value)}
                    placeholder="All Parties"
                    options={sellers.map((s) => ({ value: s.id, label: s.name }))}
                  />
                  <Select
                    label="Filter by Quality"
                    className="flex-1 basis-full sm:basis-auto sm:min-w-[180px]"
                    value={filterQuality}
                    onChange={(e) => setFilterQuality(e.target.value)}
                    placeholder="All Qualities"
                    options={state.yarnQualities || []}
                  />
                </div>

                <Table
                  columns={historyColumns}
                  data={filteredBills}
                  emptyMessage="No yarn bills match these filters."
                  emptyActionLabel="Add first bill"
                  onEmptyAction={() => document.getElementById('yarn-form')?.scrollIntoView({ behavior: 'smooth' })}
                />
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'stock' && (
          <div className="space-y-4">
            <Card title="Yarn Stock by Quality" subtitle="Available = total yarn bought for each quality">
              {computed.yarnStock.rows.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-base font-bold text-text-main mb-2">No yarn stock data yet.</p>
                  <Button icon={FileText} onClick={() => setActiveTab('bill')}>
                    Add first bill
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {computed.yarnStock.rows.map((item) => (
                    <div
                      key={item.quality}
                      className={`bg-bg rounded-card p-3.5 border-2 flex flex-col gap-1.5 ${
                        item.isLow ? 'border-accent' : 'border-border'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-extrabold text-sm sm:text-base text-text-main">
                          <Package className="w-4 h-4 text-primary flex-shrink-0" />
                          <span>{item.quality}</span>
                        </div>
                        {item.isLow && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-accent text-surface text-xs font-extrabold">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Low stock</span>
                          </span>
                        )}
                      </div>
                      <div className={`text-xl sm:text-2xl font-extrabold mt-0.5 ${item.isLow ? 'text-accent' : 'text-primary'}`}>
                        {formatQty(item.availableKg)} KG
                      </div>
                      <div className="text-xs font-semibold text-text-muted">Available Stock</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title="Party-wise Yarn Bought" subtitle="Total KG bought from each Yarn Seller per quality">
              <Table
                columns={[
                  { key: 'partyName', label: 'Party' },
                  { key: 'quality', label: 'Quality' },
                  {
                    key: 'kg',
                    label: 'KG Bought',
                    align: 'right',
                    render: (r) => <span className="font-bold">{formatQty(r.kg)} KG</span>,
                  },
                  ...(isAdmin
                    ? [
                        {
                          key: 'total',
                          label: 'Total ₹',
                          align: 'right',
                          render: (r) => <span className="font-extrabold">{formatRupees(r.total)}</span>,
                        },
                      ]
                    : []),
                ]}
                data={computed.partyWiseYarn}
                emptyMessage="No yarn bills saved for any party yet."
              />
            </Card>
          </div>
        )}

        <Modal
          isOpen={partyModalOpen}
          onClose={() => setPartyModalOpen(false)}
          title="Add New Yarn Seller"
          subtitle="New party will be auto-selected in your form"
          maxWidth="max-w-lg"
        >
          <form onSubmit={handleSaveNewParty} className="space-y-4">
            <Input
              label="Party Name"
              required
              value={partyForm.name}
              onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })}
              placeholder="Example: Shree Ganesh Yarn"
            />
            <Input
              label="Mobile Number"
              required
              value={partyForm.mobile}
              onChange={(e) => setPartyForm({ ...partyForm, mobile: e.target.value })}
              placeholder="10-digit mobile number"
            />
            <div>
              <Input
                label="GST Number"
                value={partyForm.gst}
                onChange={(e) => setPartyForm({ ...partyForm, gst: e.target.value.toUpperCase() })}
                placeholder="Optional (15 characters)"
                helper="Example: 24AABCS1429B1Z5"
              />
              {!gstCheck.valid && (
                <div className="mt-2 p-3 rounded border-2 border-accent bg-bg text-accent text-sm font-bold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <span>{gstCheck.warning}</span>
                </div>
              )}
            </div>
            <Input
              label="City"
              value={partyForm.city}
              onChange={(e) => setPartyForm({ ...partyForm, city: e.target.value })}
              placeholder="Example: Surat"
            />
            {partyError && (
              <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{partyError}</span>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" icon={X} onClick={() => setPartyModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" icon={Save}>
                Save Party
              </Button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          message={
            deleteTarget
              ? `Remove yarn bill ${deleteTarget.billNo}? Yarn stock and balances will be corrected automatically.`
              : undefined
          }
          onConfirm={() => {
            if (deleteTarget) actions.deleteYarnPurchase(deleteTarget.id);
          }}
        />
      </div>
    </>
  );
}
