import React, { useState } from 'react';
import { AlertCircle, Edit3, HardHat, Save, UserPlus, Users, X } from 'lucide-react';
import { useStore } from '../../store';
import { formatRupees } from '../../utils/formatters';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import Table from '../../components/Table';
import { BigSwitch, StatusBadge } from '../../components/PeriodFilter';

const emptyOperator = { id: null, name: '', mobile: '', status: 'Working' };

export default function KarigarListTab({ onOpenKarigar }) {
  const { state, isAdmin, actions } = useStore();
  const [view, setView] = useState('workers');
  const [opModalOpen, setOpModalOpen] = useState(false);
  const [opForm, setOpForm] = useState(emptyOperator);
  const [opError, setOpError] = useState('');

  const openOperator = (op) => {
    setOpError('');
    setOpForm(op ? { ...emptyOperator, ...op } : emptyOperator);
    setOpModalOpen(true);
  };

  const handleSaveOperator = (e) => {
    e.preventDefault();
    const res = actions.saveOperator(opForm);
    if (!res.ok) {
      setOpError(res.error);
      return;
    }
    setOpModalOpen(false);
  };

  const statusColumn = {
    key: 'status',
    label: 'Status',
    render: (r) => <StatusBadge text={r.status || 'Working'} tone={r.status === 'Left' ? 'danger' : 'success'} />,
  };

  return (
    <div className="space-y-6">
      <BigSwitch
        value={view}
        onChange={setView}
        options={[
          { id: 'workers', label: 'Workers', sub: `${(state.karigars || []).length} karigars`, icon: Users },
          { id: 'operators', label: 'Operators', sub: `${(state.operators || []).length} operators`, icon: HardHat },
        ]}
      />

      {view === 'workers' && (
        <Card
          title="Workers (Karigar List)"
          subtitle="All factory workers and their working status"
          rightAction={
            <Button icon={UserPlus} onClick={() => onOpenKarigar(null)}>
              + Add Karigar
            </Button>
          }
        >
          <Table
            columns={[
              { key: 'name', label: 'Karigar Name', render: (r) => <span className="font-bold">{r.name}</span> },
              { key: 'mobile', label: 'Mobile', render: (r) => r.mobile || '-' },
              ...(isAdmin
                ? [
                    {
                      key: 'rate',
                      label: 'Per Meter Rate',
                      align: 'right',
                      render: (r) => <span className="font-bold">{formatRupees(r.rate, true)} / m</span>,
                    },
                    {
                      key: 'pieceRate',
                      label: 'Per Saree Piece',
                      align: 'right',
                      render: (r) =>
                        Number(r.pieceRate) > 0 ? (
                          <span className="font-bold">{formatRupees(r.pieceRate, true)} / pc</span>
                        ) : (
                          '-'
                        ),
                    },
                  ]
                : []),
              statusColumn,
              ...(isAdmin
                ? [
                    {
                      key: 'actions',
                      label: 'Edit',
                      align: 'center',
                      render: (r) => (
                        <Button
                          variant="secondary"
                          icon={Edit3}
                          className="px-3 min-h-[38px]"
                          onClick={() =>
                            onOpenKarigar({
                              id: r.id,
                              name: r.name,
                              mobile: r.mobile || '',
                              rate: String(r.rate ?? 0),
                              pieceRate: Number(r.pieceRate) > 0 ? String(r.pieceRate) : '',
                              status: r.status || 'Working',
                            })
                          }
                        >
                          Edit
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
            data={state.karigars || []}
            emptyMessage="No Karigars added yet."
            emptyActionLabel="Add first Karigar"
            onEmptyAction={() => onOpenKarigar(null)}
          />
        </Card>
      )}

      {view === 'operators' && (
        <Card
          title="Operators"
          subtitle="Operators look after machines. They are not login users."
          rightAction={
            <Button icon={UserPlus} onClick={() => openOperator(null)}>
              + Add Operator
            </Button>
          }
        >
          <Table
            columns={[
              { key: 'name', label: 'Operator Name', render: (r) => <span className="font-bold">{r.name}</span> },
              { key: 'mobile', label: 'Mobile', render: (r) => r.mobile || '-' },
              {
                key: 'machines',
                label: 'Machines',
                render: (r) =>
                  (state.machines || [])
                    .filter((m) => m.operatorId === r.id)
                    .map((m) => m.machineNo)
                    .join(', ') || '-',
              },
              statusColumn,
              ...(isAdmin
                ? [
                    {
                      key: 'actions',
                      label: 'Edit',
                      align: 'center',
                      render: (r) => (
                        <Button variant="secondary" icon={Edit3} className="px-3 min-h-[38px]" onClick={() => openOperator(r)}>
                          Edit
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
            data={state.operators || []}
            emptyMessage="No operators added yet."
            emptyActionLabel="Add first Operator"
            onEmptyAction={() => openOperator(null)}
          />
        </Card>
      )}

      <Modal
        isOpen={opModalOpen}
        onClose={() => setOpModalOpen(false)}
        title={opForm.id ? 'Edit Operator' : 'Add New Operator'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveOperator} className="space-y-4">
          <Input
            label="Operator Name"
            required
            value={opForm.name}
            onChange={(e) => setOpForm({ ...opForm, name: e.target.value })}
            placeholder="Example: Hareshbhai Desai"
          />
          <Input
            label="Mobile Number"
            value={opForm.mobile}
            onChange={(e) => setOpForm({ ...opForm, mobile: e.target.value })}
            placeholder="Optional mobile number"
          />
          {opForm.id && isAdmin && (
            <Select
              label="Status"
              value={opForm.status}
              onChange={(e) => setOpForm({ ...opForm, status: e.target.value })}
              placeholder=""
              options={['Working', 'Left']}
            />
          )}
          {opError && (
            <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{opError}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" icon={X} onClick={() => setOpModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={Save}>
              Save Operator
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
