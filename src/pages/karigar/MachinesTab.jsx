import React, { useMemo, useState } from 'react';
import { AlertCircle, Cog, Edit3, Plus, Power, PowerOff, Save, Trash2, X } from 'lucide-react';
import { useStore } from '../../store';
import { MACHINE_TYPES, isSareeMachine } from '../../store/selectors';
import { formatQty } from '../../utils/formatters';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ConfirmDialog from '../../components/ConfirmDialog';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import StatTile from '../../components/StatTile';
import Table from '../../components/Table';
import { StatusBadge } from '../../components/PeriodFilter';

const emptyMachine = { id: null, machineNo: '', type: MACHINE_TYPES[0], workerId: '', operatorId: '', status: 'Running' };

export default function MachinesTab() {
  const { state, isAdmin, actions, selectors, showToast } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyMachine);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const karigarMap = useMemo(() => new Map((state.karigars || []).map((k) => [k.id, k.name])), [state.karigars]);
  const operatorMap = useMemo(() => new Map((state.operators || []).map((o) => [o.id, o.name])), [state.operators]);
  const rows = useMemo(
    () =>
      selectors
        .selectMachineTodayMonth(state)
        .sort((a, b) => String(a.machineNo).localeCompare(String(b.machineNo), undefined, { numeric: true })),
    [state, selectors]
  );

  const runningCount = rows.filter((r) => r.status !== 'Stopped').length;

  const openModal = (machine) => {
    setError('');
    setForm(machine ? { ...emptyMachine, ...machine } : emptyMachine);
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const res = actions.saveMachine(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setModalOpen(false);
  };

  const output = (r, period) =>
    isSareeMachine(r)
      ? `${formatQty(period === 'today' ? r.todayPieces : r.monthPieces)} pcs`
      : `${formatQty(period === 'today' ? r.todayMeter : r.monthMeter)} m`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatTile label="Total Machines" value={rows.length} icon={Cog} tone="primary" />
        <StatTile label="Running" value={runningCount} icon={Power} tone="success" />
        <StatTile label="Stopped" value={rows.length - runningCount} icon={PowerOff} tone="accent" />
      </div>

      <Card
        title="Machines"
        subtitle="Production shows meters, or saree pieces for Rapier Jacquard machines"
        rightAction={
          isAdmin ? (
            <Button icon={Plus} onClick={() => openModal(null)}>
              + Add Machine
            </Button>
          ) : null
        }
      >
        <Table
          columns={[
            { key: 'machineNo', label: 'Machine No', render: (r) => <span className="font-extrabold">{r.machineNo}</span> },
            { key: 'type', label: 'Type' },
            { key: 'workerId', label: 'Worker', render: (r) => karigarMap.get(r.workerId) || '-' },
            { key: 'operatorId', label: 'Operator', render: (r) => operatorMap.get(r.operatorId) || '-' },
            {
              key: 'status',
              label: 'Status',
              render: (r) => (
                <StatusBadge text={r.status || 'Running'} tone={r.status === 'Stopped' ? 'accent' : 'success'} />
              ),
            },
            { key: 'today', label: 'Today', align: 'right', render: (r) => <span className="font-bold">{output(r, 'today')}</span> },
            { key: 'month', label: 'This Month', align: 'right', render: (r) => <span className="font-extrabold text-primary">{output(r, 'month')}</span> },
            ...(isAdmin
              ? [
                  {
                    key: 'actions',
                    label: 'Actions',
                    align: 'center',
                    render: (r) => (
                      <div className="flex items-center justify-center gap-2">
                        <Button variant="secondary" icon={Edit3} className="px-3 min-h-[38px]" onClick={() => openModal(r)}>
                          Edit
                        </Button>
                        <Button variant="outlineDanger" icon={Trash2} className="px-3 min-h-[38px]" onClick={() => setDeleteTarget(r)}>
                          Remove
                        </Button>
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
          data={rows}
          emptyMessage={isAdmin ? 'No machines added yet.' : 'No machines added yet. Admin can add machines.'}
          emptyActionLabel={isAdmin ? 'Add first machine' : undefined}
          onEmptyAction={isAdmin ? () => openModal(null) : undefined}
        />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? `Edit Machine ${form.machineNo}` : 'Add New Machine'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Machine No"
            required
            value={form.machineNo}
            onChange={(e) => setForm({ ...form, machineNo: e.target.value })}
            placeholder="Example: M-08"
            helper="Each machine must have a different number"
          />
          <Select
            label="Machine Type"
            required
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            placeholder=""
            options={MACHINE_TYPES}
            helper="Rapier Jacquard machines are used for sarees"
          />
          <Select
            label="Assigned Worker"
            value={form.workerId}
            onChange={(e) => setForm({ ...form, workerId: e.target.value })}
            placeholder="No worker"
            options={(state.karigars || []).filter((k) => k.status !== 'Left').map((k) => ({ value: k.id, label: k.name }))}
          />
          <Select
            label="Assigned Operator"
            value={form.operatorId}
            onChange={(e) => setForm({ ...form, operatorId: e.target.value })}
            placeholder="No operator"
            options={(state.operators || []).filter((o) => o.status !== 'Left').map((o) => ({ value: o.id, label: o.name }))}
            helper="Add operators in Karigar List > Operators"
          />
          <Select
            label="Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            placeholder=""
            options={['Running', 'Stopped']}
          />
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
              Save Machine
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        message={deleteTarget ? `Are you sure you want to remove machine ${deleteTarget.machineNo}?` : undefined}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = actions.deleteMachine(deleteTarget.id);
          if (!res.ok) showToast(res.error, 'danger');
        }}
      />
    </div>
  );
}
