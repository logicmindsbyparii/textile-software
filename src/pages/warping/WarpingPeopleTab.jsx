import React, { useState } from 'react';
import { AlertCircle, Edit3, Save, UserPlus, X } from 'lucide-react';
import { useStore } from '../../store';
import { WARPING_TYPES, warpingTypeLabel } from '../../store/selectors';
import { formatRupees } from '../../utils/formatters';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import Table from '../../components/Table';
import { StatusBadge } from '../../components/PeriodFilter';

const emptyPerson = { id: null, name: '', mobile: '', type: 'worker', ratePerBeam: '', status: 'Working' };

export default function WarpingPeopleTab() {
  const { state, isAdmin, actions } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyPerson);
  const [error, setError] = useState('');

  const open = (p) => {
    setError('');
    setForm(p ? { ...emptyPerson, ...p, ratePerBeam: String(p.ratePerBeam ?? '') } : emptyPerson);
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const res = actions.saveWarpingPerson(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setModalOpen(false);
  };

  const people = [...(state.warpingPeople || [])].sort(
    (a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name)
  );

  return (
    <Card
      title="Warping People"
      subtitle="Warping Masters and Warping Workers. They are records only and do not log in."
      rightAction={
        isAdmin ? (
          <Button icon={UserPlus} onClick={() => open(null)}>
            + Add Person
          </Button>
        ) : null
      }
    >
      <Table
        columns={[
          { key: 'name', label: 'Name', render: (r) => <span className="font-bold">{r.name}</span> },
          { key: 'mobile', label: 'Mobile', render: (r) => r.mobile || '-' },
          {
            key: 'type',
            label: 'Type',
            render: (r) => <StatusBadge text={warpingTypeLabel(r.type)} tone={r.type === 'master' ? 'info' : 'success'} />,
          },
          ...(isAdmin
            ? [
                {
                  key: 'ratePerBeam',
                  label: 'Rate per Beam',
                  align: 'right',
                  render: (r) => <span className="font-bold">{formatRupees(r.ratePerBeam)}</span>,
                },
              ]
            : []),
          {
            key: 'status',
            label: 'Status',
            render: (r) => <StatusBadge text={r.status || 'Working'} tone={r.status === 'Left' ? 'danger' : 'success'} />,
          },
          ...(isAdmin
            ? [
                {
                  key: 'actions',
                  label: 'Edit',
                  align: 'center',
                  render: (r) => (
                    <Button variant="secondary" icon={Edit3} className="px-3 min-h-[38px]" onClick={() => open(r)}>
                      Edit
                    </Button>
                  ),
                },
              ]
            : []),
        ]}
        data={people}
        emptyMessage={isAdmin ? 'No warping people added yet.' : 'No warping people added yet. Admin can add them.'}
        emptyActionLabel={isAdmin ? 'Add first person' : undefined}
        onEmptyAction={isAdmin ? () => open(null) : undefined}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Warping Person' : 'Add Warping Person'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Example: Bharatbhai Joshi"
          />
          <Input
            label="Mobile Number"
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            placeholder="Optional mobile number"
          />
          <Select
            label="Type"
            required
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            placeholder=""
            options={WARPING_TYPES}
          />
          <Input
            label="Rate per Beam (₹)"
            type="number"
            step="0.01"
            min="0"
            value={form.ratePerBeam}
            onChange={(e) => setForm({ ...form, ratePerBeam: e.target.value })}
            placeholder="Example: 300"
            helper="Salary = beams completed × this rate. Old beams keep their saved rate."
          />
          {form.id && (
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              placeholder=""
              options={['Working', 'Left']}
            />
          )}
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
              Save
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}
