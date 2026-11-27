import React, { useMemo, useState } from 'react';
import { AlertCircle, Banknote, Edit3, Eye, Save, UserPlus, X } from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, getTodayString } from '../../utils/dateUtils';
import { formatRupees } from '../../utils/formatters';
import Button from '../../components/Button';
import Card from '../../components/Card';
import DateBox from '../../components/DateBox';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import StatTile from '../../components/StatTile';
import Table from '../../components/Table';
import { StatusBadge } from '../../components/PeriodFilter';

const emptyBroker = { id: null, name: '', mobile: '', city: '', commissionPct: '', status: 'Active' };

export default function BrokersTab() {
  const { state, actions, selectors } = useStore();
  const brokers = useMemo(() => selectors.selectBrokers(state), [state, selectors]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyBroker);
  const [error, setError] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({ date: getTodayString(), amount: '', mode: 'Cash', remarks: '' });
  const [payError, setPayError] = useState('');

  const detail = brokers.find((b) => b.id === detailId);

  const open = (b) => {
    setError('');
    setForm(b ? { ...emptyBroker, ...b, commissionPct: String(b.commissionPct ?? '') } : emptyBroker);
    setModalOpen(true);
  };
  const save = (e) => {
    e.preventDefault();
    const res = actions.saveBroker(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setModalOpen(false);
  };
  const openPay = () => {
    setPayError('');
    setPayForm({ date: getTodayString(), amount: detail?.commissionBalance > 0 ? String(detail.commissionBalance) : '', mode: 'Cash', remarks: '' });
    setPayOpen(true);
  };
  const pay = (e) => {
    e.preventDefault();
    const res = actions.payBrokerCommission({ brokerId: detailId, ...payForm });
    if (!res.ok) {
      setPayError(res.error);
      return;
    }
    setPayOpen(false);
  };

  return (
    <Card
      title="Brokers"
      subtitle="Commission is calculated on the challan amount, using the % saved on each challan"
      rightAction={
        <Button icon={UserPlus} onClick={() => open(null)}>
          Add Broker
        </Button>
      }
    >
      <Table
        columns={[
          { key: 'name', label: 'Name', render: (r) => <span className="font-bold">{r.name}</span> },
          { key: 'mobile', label: 'Mobile', render: (r) => r.mobile || '-' },
          { key: 'city', label: 'City', render: (r) => r.city || '-' },
          { key: 'commissionPct', label: 'Commission', align: 'right', render: (r) => `${r.commissionPct}%` },
          { key: 'totalBusiness', label: 'Business', align: 'right', render: (r) => formatRupees(r.totalBusiness) },
          { key: 'commissionBalance', label: 'Commission Due', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.commissionBalance)}</span> },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge text={r.status} tone={r.status === 'Inactive' ? 'danger' : 'success'} /> },
          {
            key: 'actions',
            label: 'Actions',
            align: 'center',
            render: (r) => (
              <div className="flex justify-center gap-2">
                <Button variant="soft" icon={Eye} className="px-3 min-h-[38px]" onClick={() => setDetailId(r.id)}>
                  Details
                </Button>
                <Button variant="secondary" icon={Edit3} className="px-3 min-h-[38px]" onClick={() => open(r)}>
                  Edit
                </Button>
              </div>
            ),
          },
        ]}
        data={brokers}
        emptyMessage="No brokers added yet."
        emptyActionLabel="Add first broker"
        onEmptyAction={() => open(null)}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? 'Edit Broker' : 'Add Broker'} maxWidth="max-w-lg">
        <form onSubmit={save} className="space-y-4">
          <Input label="Broker Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Example: Kantibhai Shah" />
          <Input label="Mobile Number" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="Optional" />
          <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Optional" />
          <Input
            label="Commission %"
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={form.commissionPct}
            onChange={(e) => setForm({ ...form, commissionPct: e.target.value })}
            placeholder="Example: 1"
            helper="On challan amount. Old challans keep their saved %."
          />
          {form.id && <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} placeholder="" options={['Active', 'Inactive']} />}
          {error && (
            <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" icon={X} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={Save}>
              Save Broker
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(detail)} onClose={() => setDetailId(null)} title={detail?.name || ''} subtitle={detail ? `${detail.city || ''} • ${detail.commissionPct}% commission` : ''} maxWidth="max-w-3xl">
        {detail && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatTile label="Total Business" value={formatRupees(detail.totalBusiness)} />
              <StatTile label="Commission Earned" value={formatRupees(detail.commissionEarned)} tone="info" />
              <StatTile label="Commission Paid" value={formatRupees(detail.commissionPaid)} tone="success" />
              <StatTile label="Commission Balance" value={formatRupees(detail.commissionBalance)} tone={detail.commissionBalance > 0 ? 'accent' : 'default'} />
            </div>
            <Button variant="success" icon={Banknote} onClick={openPay}>
              Pay Commission
            </Button>
            <div>
              <h4 className="text-lg font-extrabold mb-2">Challans</h4>
              <Table
                columns={[
                  { key: 'challanNo', label: 'Challan No' },
                  { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                  { key: 'partyName', label: 'Party' },
                  { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatRupees(r.amount) },
                  { key: 'commissionPct', label: '%', align: 'right', render: (r) => `${r.commissionPct || 0}%` },
                  { key: 'commission', label: 'Commission', align: 'right', render: (r) => formatRupees((r.amount * Number(r.commissionPct || 0)) / 100) },
                ]}
                data={detail.challans}
                emptyMessage="No challans with this broker yet."
              />
            </div>
            <div>
              <h4 className="text-lg font-extrabold mb-2">Commission Payments</h4>
              <Table
                columns={[
                  { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                  { key: 'mode', label: 'Mode' },
                  { key: 'remarks', label: 'Remarks', render: (r) => r.remarks || '-' },
                  { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatRupees(r.amount) },
                ]}
                data={detail.payments}
                emptyMessage="No commission paid yet."
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={payOpen} onClose={() => setPayOpen(false)} title="Pay Commission" subtitle={detail?.name} maxWidth="max-w-lg">
        <form onSubmit={pay} className="space-y-4">
          <DateBox label="Date" required value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} />
          <Input label="Amount (₹)" required type="number" step="0.01" min="0" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
          <Select label="Mode" value={payForm.mode} onChange={(e) => setPayForm({ ...payForm, mode: e.target.value })} placeholder="" options={['Cash', 'Bank', 'UPI']} />
          <Input label="Remarks" value={payForm.remarks} onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })} placeholder="Optional" helper="Saved as a Broker Commission expense" />
          {payError && (
            <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{payError}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" icon={X} onClick={() => setPayOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="success" icon={Save}>
              Save Payment
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}
