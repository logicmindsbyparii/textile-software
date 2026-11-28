import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Handshake,
  Edit3,
  Eye,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import { formatDateDisplay } from '../utils/dateUtils';
import { formatQty, formatRupees } from '../utils/formatters';
import { validateGst } from '../utils/gst';
import Button from '../components/Button';
import Card from '../components/Card';
import ConfirmDialog from '../components/ConfirmDialog';
import HelpButton from '../components/HelpButton';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Select from '../components/Select';
import StatTile from '../components/StatTile';
import Table from '../components/Table';
import Tabs from '../components/Tabs';
import BrokersTab from './parties/BrokersTab';

export default function Parties() {
  const { state, actions, selectors, showToast } = useStore();

  const [tab, setTab] = useState('parties');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    id: null,
    name: '',
    mobile: '',
    gst: '',
    city: '',
    type: 'seller',
  });
  const [formError, setFormError] = useState('');

  const [historyParty, setHistoryParty] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const gstCheck = validateGst(form.gst);

  const filteredParties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (state.parties || []).filter((p) => {
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.mobile || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q) ||
        (p.gst || '').toLowerCase().includes(q)
      );
    });
  }, [state.parties, search, typeFilter]);

  const openNewParty = () => {
    setFormError('');
    setForm({ id: null, name: '', mobile: '', gst: '', city: '', type: 'seller' });
    setModalOpen(true);
  };

  const openEditParty = (party) => {
    setFormError('');
    setForm({
      id: party.id,
      name: party.name,
      mobile: party.mobile || '',
      gst: party.gst || '',
      city: party.city || '',
      type: party.type || 'seller',
    });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setFormError('');
    const res = actions.saveParty(form);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setModalOpen(false);
  };

  const handleTryDelete = (party) => {
    const details = selectors.selectPartyDetails(state, party.id);
    if (details.hasEntries) {
      showToast(
        'Cannot remove this party because they have saved bills, orders, challans or money entries.',
        'danger'
      );
      return;
    }
    setDeleteTarget(party);
  };

  const historyData = useMemo(() => {
    if (!historyParty) return null;
    return selectors.selectPartyDetails(state, historyParty.id);
  }, [historyParty, state, selectors]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-text-main">Parties</h1>
          <p className="text-sm font-medium text-text-muted mt-0.5">
            All Yarn Sellers and Cloth Customers in one place
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab === 'parties' && (
            <Button icon={Plus} onClick={openNewParty}>
              Add Party
            </Button>
          )}
          <HelpButton
            title="Parties Page Help"
            lines={
              tab === 'parties'
                ? [
                    '1. See every Yarn Seller and Customer with mobile, GST number, and city.',
                    '2. Tap "History" to see yarn bills, orders, challans, warping and beam bills, and money received or paid.',
                    '3. Parties that already have saved entries cannot be deleted to keep your accounts safe.',
                  ]
                : [
                    '1. Brokers get commission % on the challan amount of challans they bring.',
                    '2. Tap "Details" to see total business, commission earned, paid and balance.',
                    '3. "Pay Commission" saves a Broker Commission expense automatically.',
                  ]
            }
          />
        </div>
      </div>

      <Tabs
        tabs={[
          { id: 'parties', label: 'Parties', icon: Building2, badge: (state.parties || []).length },
          { id: 'brokers', label: 'Brokers', icon: Handshake, badge: (state.brokers || []).length },
        ]}
        activeTab={tab}
        onChange={setTab}
      />

      {tab === 'brokers' && <BrokersTab />}

      {/* Search and Filter */}
      {tab === 'parties' && (
      <Card>
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div className="flex-1 basis-full sm:basis-auto sm:min-w-[220px]">
            <label className="text-xs sm:text-sm font-bold text-text-main block mb-1">
              Search Parties
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, mobile, city or GST..."
                className="w-full min-h-[36px] pl-9 pr-3 rounded border border-border focus:border-primary bg-surface text-sm font-semibold text-text-main"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Parties' },
              { id: 'seller', label: 'Yarn Sellers' },
              { id: 'customer', label: 'Customers' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`min-h-[36px] px-3 rounded border text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  typeFilter === t.id
                    ? 'bg-primary text-surface border-primary'
                    : 'bg-bg text-text-main border-border hover:border-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <Table
          columns={[
            {
              key: 'name',
              label: 'Party Name',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => setHistoryParty(r)}
                  className="text-left font-extrabold text-primary hover:underline cursor-pointer"
                >
                  {r.name}
                </button>
              ),
            },
            {
              key: 'type',
              label: 'Type',
              render: (r) => (
                <span
                  className={`inline-block px-2 py-0.5 rounded text-xs font-extrabold border whitespace-nowrap ${
                    r.type === 'seller'
                      ? 'border-primary text-primary bg-primary-light'
                      : 'border-info text-info bg-bg'
                  }`}
                >
                  {r.type === 'seller' ? 'Yarn Seller' : 'Customer'}
                </span>
              ),
            },
            { key: 'mobile', label: 'Mobile', render: (r) => <span className="whitespace-nowrap">{r.mobile || '-'}</span> },
            { key: 'gst', label: 'GST No', render: (r) => <span className="whitespace-nowrap">{r.gst || '-'}</span> },
            { key: 'city', label: 'City', render: (r) => <span className="whitespace-nowrap">{r.city || '-'}</span> },
            {
              key: 'actions',
              label: 'Actions',
              align: 'center',
              render: (r) => (
                <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                  <Button
                    size="sm"
                    variant="soft"
                    icon={Eye}
                    onClick={() => setHistoryParty(r)}
                  >
                    History
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Edit3}
                    onClick={() => openEditParty(r)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outlineDanger"
                    icon={Trash2}
                    onClick={() => handleTryDelete(r)}
                  >
                    Remove
                  </Button>
                </div>
              ),
            },
          ]}
          data={filteredParties}
          emptyMessage="No parties added yet."
          emptyActionLabel="Add first entry"
          onEmptyAction={openNewParty}
        />
      </Card>
      )}

      {/* Add / Edit Party Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Party Details' : 'Add New Party'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Select
            label="Party Type"
            required
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            placeholder=""
            options={[
              { value: 'seller', label: 'Yarn Seller' },
              { value: 'customer', label: 'Customer' },
            ]}
          />
          <Input
            label="Party Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Example: Shree Ganesh Yarn Agency"
          />
          <Input
            label="Mobile Number"
            required
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            placeholder="10-digit mobile number"
          />
          <div>
            <Input
              label="GST Number"
              value={form.gst}
              onChange={(e) => setForm({ ...form, gst: e.target.value.toUpperCase() })}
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
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            placeholder="Example: Surat"
          />
          {formError && (
            <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" icon={X} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={Save}>
              Save Party
            </Button>
          </div>
        </form>
      </Modal>

      {/* Party History Modal */}
      <Modal
        isOpen={Boolean(historyParty)}
        onClose={() => setHistoryParty(null)}
        title={historyParty?.name || 'Party History'}
        subtitle={
          historyParty
            ? `${historyParty.type === 'seller' ? 'Yarn Seller' : 'Customer'} | Mobile: ${
                historyParty.mobile || '-'
              } | GST: ${historyParty.gst || 'None'} | City: ${historyParty.city || '-'}`
            : ''
        }
        maxWidth="max-w-4xl"
      >
        {historyParty && historyData && (
          <div className="space-y-5">
            {historyParty.type === 'seller' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <StatTile
                    label="Total KG Bought"
                    value={`${formatQty(historyData.sellerTotals.totalKg)} KG`}
                    icon={Building2}
                    tone="info"
                  />
                  <StatTile
                    label="Total Amount"
                    value={formatRupees(historyData.sellerTotals.totalAmount)}
                  />
                  <StatTile
                    label="Total Paid"
                    value={formatRupees(historyData.sellerTotals.totalPaid)}
                    tone="success"
                  />
                  <StatTile
                    label="Balance"
                    value={formatRupees(historyData.sellerTotals.totalBalance)}
                    tone={historyData.sellerTotals.totalBalance > 0 ? 'danger' : 'default'}
                  />
                </div>
                <Table
                  columns={[
                    { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                    { key: 'billNo', label: 'Bill No', render: (r) => <span className="font-bold">{r.billNo}</span> },
                    { key: 'billNumber', label: 'Party Bill No', render: (r) => r.billNumber || '-' },
                    { key: 'quality', label: 'Quality' },
                    { key: 'kg', label: 'KG', align: 'right', render: (r) => `${formatQty(r.kg)} KG` },
                    { key: 'rate', label: 'Rate', align: 'right', render: (r) => formatRupees(r.rate) },
                    { key: 'total', label: 'Total', align: 'right', render: (r) => formatRupees(r.total) },
                    { key: 'balance', label: 'Balance', align: 'right', render: (r) => formatRupees(r.balance) },
                  ]}
                  data={historyData.purchases}
                  emptyMessage="No yarn bought from this seller yet."
                />
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <StatTile
                    label="Total Meter Ordered"
                    value={`${formatQty(historyData.customerTotals.totalMeter)} m`}
                    icon={Building2}
                    tone="info"
                  />
                  <StatTile
                    label="Total Value"
                    value={formatRupees(historyData.customerTotals.totalAmount)}
                  />
                  <StatTile
                    label="Advance Paid"
                    value={formatRupees(historyData.customerTotals.totalAdvance)}
                    tone="success"
                  />
                  <StatTile
                    label="Balance"
                    value={formatRupees(historyData.customerTotals.totalBalance)}
                    tone={historyData.customerTotals.totalBalance > 0 ? 'accent' : 'default'}
                  />
                </div>
                <Table
                  columns={[
                    { key: 'orderDate', label: 'Order Date', render: (r) => formatDateDisplay(r.orderDate) },
                    { key: 'deliveryDate', label: 'Deliver By', render: (r) => formatDateDisplay(r.deliveryDate) },
                    { key: 'quality', label: 'Cloth Quality' },
                    {
                      key: 'requiredMeter',
                      label: 'Meter',
                      align: 'right',
                      render: (r) => `${formatQty(r.requiredMeter)} ${r.itemType === "saree" ? "pcs" : "m"}`,
                    },
                    {
                      key: 'total',
                      label: 'Total',
                      align: 'right',
                      render: (r) => formatRupees(Number(r.requiredMeter || 0) * Number(r.rate || 0)),
                    },
                    { key: 'status', label: 'Status' },
                  ]}
                  data={historyData.orders}
                  emptyMessage="No orders from this customer yet."
                />
              </>
            )}
            {historyData.challans.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-lg font-extrabold">Challans</h4>
                <Table
                  columns={[
                    { key: 'challanNo', label: 'Challan No', render: (r) => <span className="font-bold">{r.challanNo}</span> },
                    { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                    { key: 'qty', label: 'Qty', align: 'right', render: (r) => [r.totalMeters > 0 && `${formatQty(r.totalMeters)} m`, r.totalPieces > 0 && `${formatQty(r.totalPieces)} pcs`].filter(Boolean).join(', ') },
                    { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatRupees(r.amount) },
                    { key: 'status', label: 'Status' },
                  ]}
                  data={historyData.challans}
                />
              </div>
            )}
            {historyData.warpingBills.length + historyData.beamBills.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-lg font-extrabold">Warping and Beam Bills</h4>
                <Table
                  columns={[
                    { key: 'billNo', label: 'Bill No', render: (r) => <span className="font-bold">{r.billNo}</span> },
                    { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                    { key: 'beamNumbers', label: 'Beams' },
                    { key: 'totalMeter', label: 'Meter', align: 'right', render: (r) => `${formatQty(r.totalMeter)} m` },
                    { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatRupees(r.amount) },
                  ]}
                  data={[...historyData.warpingBills, ...historyData.beamBills]}
                />
              </div>
            )}
            {historyData.receipts.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-lg font-extrabold">Money Received / Paid</h4>
                <Table
                  columns={[
                    { key: 'no', label: 'No', render: (r) => <span className="font-bold">{r.no}</span> },
                    { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                    { key: 'direction', label: 'Type', render: (r) => (r.direction === 'in' ? 'Money In' : 'Money Out') },
                    { key: 'against', label: 'Against', render: (r) => (r.against === 'yarn' ? 'Yarn' : 'Maal') },
                    { key: 'mode', label: 'Mode' },
                    { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatRupees(r.amount) },
                  ]}
                  data={historyData.receipts}
                />
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const res = actions.deleteParty(deleteTarget.id);
            if (!res.ok) showToast(res.error, 'danger');
          }
        }}
      />
    </div>
  );
}
