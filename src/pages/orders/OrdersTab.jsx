import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  FileText,
  Inbox,
  Layers,
  Plus,
  Ruler,
  Save,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, getTodayString } from '../../utils/dateUtils';
import { formatQty, formatRupees, round2 } from '../../utils/formatters';
import { validateGst } from '../../utils/gst';
import { exportOrderSlipPdf } from '../../utils/exportPdf';
import Button from '../../components/Button';
import ConfirmDialog from '../../components/ConfirmDialog';
import DateBox from '../../components/DateBox';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import { BigSwitch } from '../../components/PeriodFilter';

const EDITABLE_STATUSES = ['Pending', 'In Production', 'Ready', 'Cancelled'];

export default function OrdersTab({ openNewSignal, onMakeChallan }) {
  const { state, isAdmin, actions, selectors, showToast } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState(searchParams.get('filter') || 'all');
  const today = getTodayString();

  const customers = useMemo(() => (state.parties || []).filter((p) => p.type === 'customer'), [state.parties]);
  const partyMap = useMemo(() => new Map((state.parties || []).map((p) => [p.id, p])), [state.parties]);
  const brokerMap = useMemo(() => new Map((state.brokers || []).map((b) => [b.id, b])), [state.brokers]);
  const activeBrokers = (state.brokers || []).filter((b) => b.status !== 'Inactive');

  const emptyOrderForm = () => ({
    id: null,
    partyId: '',
    orderDate: getTodayString(),
    deliveryDate: getTodayString(),
    itemType: 'cloth',
    designNo: '',
    quality: state.clothQualities?.[0] || '',
    requiredMeter: '',
    rate: '',
    advance: '',
    brokerId: '',
    status: 'Pending',
    remarks: '',
  });
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderForm, setOrderForm] = useState(emptyOrderForm);
  const [orderError, setOrderError] = useState('');
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [partyForm, setPartyForm] = useState({ name: '', mobile: '', gst: '', city: '' });
  const [partyError, setPartyError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const isSaree = orderForm.itemType === 'saree';
  const unit = (o) => (o.itemType === 'saree' ? 'pcs' : 'm');

  useEffect(() => {
    const f = searchParams.get('filter');
    if (f) setStatusFilter(f);
  }, [searchParams]);

  const openNewOrder = () => {
    setOrderError('');
    setOrderForm(emptyOrderForm());
    setOrderModalOpen(true);
  };

  // Open the New Order popup only when the signal changes (not when the tab is re-opened)
  const lastSignal = useRef(null);
  useEffect(() => {
    if (lastSignal.current !== null && openNewSignal !== lastSignal.current && isAdmin) openNewOrder();
    lastSignal.current = openNewSignal;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openNewSignal]);

  const closeOrderModal = () => {
    setOrderModalOpen(false);
    if (searchParams.get('new') === '1') setSearchParams({});
  };

  const gstCheck = validateGst(partyForm.gst);
  const formTotal = round2(Number(orderForm.requiredMeter || 0) * Number(orderForm.rate || 0));
  const formBalance = round2(formTotal - Number(orderForm.advance || 0));

  const openEditOrder = (order) => {
    setOrderError('');
    setOrderForm({
      id: order.id,
      partyId: order.partyId,
      orderDate: order.orderDate,
      deliveryDate: order.deliveryDate,
      itemType: order.itemType || 'cloth',
      designNo: order.designNo || '',
      quality: order.quality,
      requiredMeter: String(order.requiredMeter),
      rate: String(order.rate),
      advance: String(order.advance || ''),
      brokerId: order.brokerId || '',
      status: order.status,
      remarks: order.remarks || '',
    });
    setOrderModalOpen(true);
  };

  const handleSaveOrder = (e) => {
    e.preventDefault();
    setOrderError('');
    const res = actions.saveOrder(orderForm);
    if (!res.ok) {
      setOrderError(res.error);
      return;
    }
    closeOrderModal();
  };

  const handleSaveNewCustomer = (e) => {
    e.preventDefault();
    setPartyError('');
    const res = actions.saveParty({ ...partyForm, type: 'customer' });
    if (!res.ok) {
      setPartyError(res.error);
      return;
    }
    setOrderForm((prev) => ({ ...prev, partyId: res.id }));
    setPartyForm({ name: '', mobile: '', gst: '', city: '' });
    setPartyModalOpen(false);
  };

  // Orders with delivered quantity from challans; nearest delivery date first
  const sortedOrders = useMemo(
    () =>
      selectors
        .selectOrders(state)
        .map((order) => {
          const party = partyMap.get(order.partyId);
          return {
            ...order,
            urgency: selectors.getOrderUrgency(order, today),
            fin: selectors.selectOrderFinancials(order),
            party,
            partyName: party?.name || 'Unknown Customer',
            brokerName: brokerMap.get(order.brokerId)?.name || '',
          };
        })
        .filter((item) => {
          if (statusFilter === 'pending') return item.status !== 'Delivered' && item.status !== 'Cancelled';
          if (statusFilter === 'due_soon') return item.urgency === 'due_soon' || item.urgency === 'overdue';
          if (statusFilter === 'delivered') return item.status === 'Delivered';
          return true;
        })
        .sort((a, b) => (a.deliveryDate || '9999-12-31').localeCompare(b.deliveryDate || '9999-12-31')),
    [state, statusFilter, today, partyMap, brokerMap, selectors]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 bg-surface p-3 rounded-card border border-border shadow-soft">
        {[
          { id: 'all', label: 'All' },
          { id: 'pending', label: 'Pending' },
          { id: 'due_soon', label: 'Due Soon' },
          { id: 'delivered', label: 'Delivered' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            className={`min-h-[40px] px-4 rounded border-2 text-base font-bold cursor-pointer transition-colors ${
              statusFilter === f.id ? 'bg-primary text-surface border-primary' : 'bg-bg text-text-main border-border hover:border-primary'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {sortedOrders.length === 0 ? (
        <div className="bg-surface border-2 border-dashed border-border rounded-card py-12 px-6 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-full bg-bg border border-border flex items-center justify-center text-text-muted">
            <Inbox className="w-8 h-8" />
          </div>
          <p className="text-lg font-bold text-text-main">No orders match this filter yet.</p>
          {isAdmin && (
            <Button icon={Plus} onClick={openNewOrder}>
              Add first entry
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {sortedOrders.map((order) => {
            const { urgency, fin, party } = order;
            const u = unit(order);
            const borderTone =
              urgency === 'overdue' ? 'border-danger' : urgency === 'due_soon' ? 'border-accent' : urgency === 'delivered' ? 'border-success' : 'border-border';
            const badgeConfig =
              urgency === 'overdue'
                ? { bg: 'bg-danger text-surface', icon: AlertCircle, text: 'Overdue' }
                : urgency === 'due_soon'
                ? { bg: 'bg-accent text-surface', icon: Clock, text: 'Due Soon' }
                : urgency === 'delivered'
                ? { bg: 'bg-success text-surface', icon: CheckCircle2, text: 'Delivered' }
                : urgency === 'cancelled'
                ? { bg: 'bg-text-muted text-surface', icon: X, text: 'Cancelled' }
                : { bg: 'bg-primary-light text-primary', icon: ClipboardList, text: order.status };
            const BadgeIcon = badgeConfig.icon;

            return (
              <div key={order.id} className={`bg-surface border-2 ${borderTone} rounded-card shadow-soft p-3 sm:p-4`}>
                <div className="flex flex-col gap-3">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-sm font-extrabold ${badgeConfig.bg}`}>
                        <BadgeIcon className="w-4 h-4" />
                        <span>{badgeConfig.text}</span>
                      </span>
                      {fin.isPartlyDelivered && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded border-2 border-info text-info bg-bg text-sm font-extrabold">
                          Partly delivered ({formatQty(fin.delivered)} / {formatQty(fin.required)} {u})
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-border text-sm font-bold text-text-muted">
                        {order.itemType === 'saree' ? <Layers className="w-4 h-4" /> : <Ruler className="w-4 h-4" />}
                        {order.itemType === 'saree' ? 'Saree' : 'Cloth'}
                      </span>
                      <span className="text-sm font-bold text-text-muted">Order: {formatDateDisplay(order.orderDate)}</span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-x-4 gap-y-3 pt-1 [&>div]:min-w-0 [&>div>div]:break-words">
                      <div>
                        <div className="text-sm font-bold text-text-muted">Party</div>
                        <div className="text-lg font-extrabold text-text-main">{order.partyName}</div>
                        {party?.city && <div className="text-sm font-medium text-text-muted">{party.city}</div>}
                        {order.brokerName && <div className="text-sm font-medium text-text-muted">Broker: {order.brokerName}</div>}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-text-muted">{order.itemType === 'saree' ? 'Saree' : 'Cloth Quality'}</div>
                        <div className="text-lg font-bold text-text-main">
                          {order.itemType === 'saree' ? `${order.designNo} • ${order.quality}` : order.quality}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-text-muted">{order.itemType === 'saree' ? 'Pieces' : 'Meter'}</div>
                        <div className="text-lg font-extrabold text-primary">
                          {formatQty(fin.required)} {u}
                        </div>
                        {fin.delivered > 0 && fin.delivered < fin.required && (
                          <div className="text-sm font-bold text-info">
                            Left: {formatQty(fin.remainingMeter)} {u}
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-text-muted">Deliver by</div>
                        <div
                          className={`text-lg font-extrabold ${
                            urgency === 'overdue' ? 'text-danger' : urgency === 'due_soon' ? 'text-accent' : 'text-text-main'
                          }`}
                        >
                          {formatDateDisplay(order.deliveryDate)}
                        </div>
                        <div className="text-sm font-semibold text-text-muted">Status: {order.status}</div>
                      </div>
                      {isAdmin && (
                        <div>
                          <div className="text-sm font-bold text-text-muted">Balance</div>
                          <div className="text-lg font-extrabold text-text-main">{formatRupees(fin.balance)}</div>
                          <div className="text-sm font-medium text-text-muted">Total: {formatRupees(fin.totalAmount)}</div>
                        </div>
                      )}
                    </div>

                    {order.remarks && <p className="text-sm font-medium text-text-muted pt-1">Note: {order.remarks}</p>}
                  </div>

                  {isAdmin && (
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-3 border-t border-border">
                      {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                        <Button variant="success" icon={Truck} className="col-span-2 sm:col-span-1 min-h-[40px]" onClick={() => onMakeChallan(order)}>
                          Mark Delivered
                        </Button>
                      )}
                      <Button
                        variant="soft"
                        icon={FileText}
                        className="col-span-2 sm:col-span-1 min-h-[40px]"
                        onClick={() => exportOrderSlipPdf({ order, party })}
                      >
                        PDF Slip
                      </Button>
                      <Button variant="secondary" icon={Edit3} className="min-h-[40px]" onClick={() => openEditOrder(order)}>
                        Edit
                      </Button>
                      <Button variant="outlineDanger" icon={Trash2} className="min-h-[40px]" onClick={() => setDeleteTarget(order)}>
                        Remove
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={orderModalOpen} onClose={closeOrderModal} title={orderForm.id ? 'Edit Customer Order' : 'New Customer Order'} maxWidth="max-w-3xl">
        <form onSubmit={handleSaveOrder} className="space-y-4">
          <BigSwitch
            value={orderForm.itemType}
            onChange={(t) =>
              setOrderForm({
                ...orderForm,
                itemType: t,
                quality: (t === 'saree' ? state.sareeQualities : state.clothQualities)?.[0] || '',
              })
            }
            options={[
              { id: 'cloth', label: 'Cloth (Meters)', icon: Ruler },
              { id: 'saree', label: 'Saree (Pieces)', icon: Layers },
            ]}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <Select
                label="Party (Customer)"
                required
                value={orderForm.partyId}
                onChange={(e) => setOrderForm({ ...orderForm, partyId: e.target.value })}
                placeholder="Choose customer..."
                options={customers.map((c) => ({ value: c.id, label: `${c.name}${c.city ? ` (${c.city})` : ''}` }))}
              />
            </div>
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DateBox label="Order Date" required value={orderForm.orderDate} onChange={(e) => setOrderForm({ ...orderForm, orderDate: e.target.value })} />
            <DateBox
              label="Deliver by"
              required
              value={orderForm.deliveryDate}
              onChange={(e) => setOrderForm({ ...orderForm, deliveryDate: e.target.value })}
              helper="Promised delivery date"
            />
          </div>

          <div className={`grid grid-cols-1 gap-4 ${isSaree ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
            {isSaree && (
              <Input
                label="Saree Design No"
                required
                value={orderForm.designNo}
                onChange={(e) => setOrderForm({ ...orderForm, designNo: e.target.value })}
                placeholder="Example: D-501"
              />
            )}
            <Select
              label={isSaree ? 'Saree Quality' : 'Cloth Quality'}
              required
              value={orderForm.quality}
              onChange={(e) => setOrderForm({ ...orderForm, quality: e.target.value })}
              placeholder="Choose quality..."
              options={(isSaree ? state.sareeQualities : state.clothQualities) || []}
            />
            <Input
              label={isSaree ? 'Required Pieces' : 'Required Meter'}
              required
              type="number"
              step={isSaree ? '1' : '0.01'}
              min="0"
              value={orderForm.requiredMeter}
              onChange={(e) => setOrderForm({ ...orderForm, requiredMeter: e.target.value })}
              placeholder="0"
            />
            <Input
              label={isSaree ? 'Rate per Piece (₹)' : 'Rate per Meter (₹)'}
              required
              type="number"
              step="0.01"
              min="0"
              value={orderForm.rate}
              onChange={(e) => setOrderForm({ ...orderForm, rate: e.target.value })}
              placeholder="0"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="Total Amount" readOnly value={formatRupees(formTotal)} inputClassName="text-primary" helper={`Automatic = ${isSaree ? 'Pieces' : 'Meter'} × Rate`} />
            <Input
              label="Advance Received (₹)"
              type="number"
              step="0.01"
              min="0"
              value={orderForm.advance}
              onChange={(e) => setOrderForm({ ...orderForm, advance: e.target.value })}
              placeholder="0"
              helper="Saved as a money receipt automatically"
            />
            <Input label="Balance" readOnly value={formatRupees(formBalance)} helper="Automatic = Total − Advance" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select
              label="Broker"
              value={orderForm.brokerId}
              onChange={(e) => setOrderForm({ ...orderForm, brokerId: e.target.value })}
              placeholder="No broker (optional)"
              options={activeBrokers.map((b) => ({ value: b.id, label: `${b.name} (${b.commissionPct}%)` }))}
            />
            <Select
              label="Status"
              value={orderForm.status === 'Delivered' ? 'Delivered' : orderForm.status}
              onChange={(e) => setOrderForm({ ...orderForm, status: e.target.value })}
              placeholder=""
              options={orderForm.status === 'Delivered' ? ['Delivered', ...EDITABLE_STATUSES] : EDITABLE_STATUSES}
              helper="Delivered is set automatically by challans"
            />
            <Input label="Remarks" value={orderForm.remarks} onChange={(e) => setOrderForm({ ...orderForm, remarks: e.target.value })} placeholder="Optional note..." />
          </div>

          {orderError && (
            <div className="p-3.5 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{orderError}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" icon={X} onClick={closeOrderModal}>
              Cancel
            </Button>
            <Button type="submit" icon={Save}>
              Save Order
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={partyModalOpen} onClose={() => setPartyModalOpen(false)} title="Add New Customer" maxWidth="max-w-lg">
        <form onSubmit={handleSaveNewCustomer} className="space-y-4">
          <Input label="Party Name" required value={partyForm.name} onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })} placeholder="Example: Navrang Textile House" />
          <Input label="Mobile Number" required value={partyForm.mobile} onChange={(e) => setPartyForm({ ...partyForm, mobile: e.target.value })} placeholder="10-digit mobile number" />
          <div>
            <Input
              label="GST Number"
              value={partyForm.gst}
              onChange={(e) => setPartyForm({ ...partyForm, gst: e.target.value.toUpperCase() })}
              placeholder="Optional (15 characters)"
            />
            {!gstCheck.valid && (
              <div className="mt-2 p-3 rounded border-2 border-accent bg-bg text-accent text-sm font-bold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <span>{gstCheck.warning}</span>
              </div>
            )}
          </div>
          <Input label="City" value={partyForm.city} onChange={(e) => setPartyForm({ ...partyForm, city: e.target.value })} placeholder="Example: Surat" />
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
              Save Customer
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        message="Are you sure you want to remove this order? Its advance receipt will also be removed."
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = actions.deleteOrder(deleteTarget.id);
          if (!res.ok) showToast(res.error, 'danger');
        }}
      />
    </div>
  );
}
