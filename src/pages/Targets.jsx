import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Edit3, HardHat, Plus, Save, Trash2, UserPlus, Users, X } from 'lucide-react';
import { useStore } from '../store';
import { formatDateDisplay, formatMonthLabel, getCurrentMonth, getTodayString } from '../utils/dateUtils';
import { formatQty } from '../utils/formatters';
import Button from '../components/Button';
import Card from '../components/Card';
import ConfirmDialog from '../components/ConfirmDialog';
import DateBox from '../components/DateBox';
import HelpButton from '../components/HelpButton';
import Input from '../components/Input';
import Modal from '../components/Modal';
import PeriodFilter, { BigSwitch } from '../components/PeriodFilter';
import Select from '../components/Select';
import Tabs from '../components/Tabs';

const HELP = {
  worker: [
    '1. A Worker Target is the meters one karigar should make in a day or a month.',
    '2. Achieved = that worker’s cloth meters in that day or month (from Karigar Work).',
    '3. Green "Target Done" means the target is reached. Orange "Behind" means more meters are needed.',
    '4. Only Admin can add, edit or remove targets. Supervisor can view.',
  ],
  operator: [
    '1. An Operator Target is the meters all machines of one operator should make.',
    '2. Achieved = cloth meters entered on machines assigned to that operator in that day or month.',
    '3. Assign operators to machines in Karigar Work > Machines.',
    '4. Only Admin can add, edit or remove targets. Supervisor can view.',
  ],
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'month', label: 'This Month' },
  { id: 'daily', label: 'Daily' },
  { id: 'monthly', label: 'Monthly' },
];

function ProgressCard({ t, isAdmin, onEdit, onDelete }) {
  const width = Math.min(100, Math.max(0, t.percent));
  return (
    <div className={`bg-surface border-2 rounded-card shadow-soft p-4 flex flex-col gap-3 ${t.isDone ? 'border-success' : 'border-accent'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-lg font-extrabold text-text-main break-words">{t.personName}</div>
          <div className="text-sm font-semibold text-text-muted">
            {t.period === 'daily' ? `Daily • ${formatDateDisplay(t.date)}` : `Monthly • ${formatMonthLabel(t.month)}`}
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-sm font-extrabold text-surface whitespace-nowrap ${
            t.isDone ? 'bg-success' : 'bg-accent'
          }`}
        >
          {t.isDone ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
          {t.isDone ? 'Target Done' : 'Behind'}
        </span>
      </div>

      <div>
        <div className="flex justify-between text-sm font-bold mb-1">
          <span>{t.percent}% done</span>
          <span className="text-text-muted">{formatQty(t.achieved)} / {formatQty(t.target)} m</span>
        </div>
        <div
          className="w-full h-4 rounded bg-bg border border-border overflow-hidden"
          role="progressbar"
          aria-valuenow={width}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={`h-full ${t.isDone ? 'bg-success' : 'bg-accent'}`} style={{ width: `${width}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ['Target', t.target, 'text-text-main'],
          ['Achieved', t.achieved, 'text-primary'],
          ['Remaining', t.remaining, t.remaining > 0 ? 'text-accent' : 'text-success'],
        ].map(([label, value, cls]) => (
          <div key={label} className="bg-bg rounded border border-border px-1 py-2">
            <div className="text-sm font-bold text-text-muted">{label}</div>
            <div className={`text-base font-extrabold ${cls}`}>{formatQty(value)} m</div>
          </div>
        ))}
      </div>

      {isAdmin && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" icon={Edit3} className="min-h-[38px]" onClick={onEdit}>
            Edit
          </Button>
          <Button variant="outlineDanger" icon={Trash2} className="min-h-[38px]" onClick={onDelete}>
            Remove
          </Button>
        </div>
      )}
    </div>
  );
}

export default function Targets() {
  const { state, isAdmin, actions, selectors } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const readTab = (t) => (t === 'operator' ? 'operator' : 'worker');
  const [kind, setKind] = useState(readTab(searchParams.get('tab')));
  useEffect(() => {
    const t = searchParams.get('tab');
    if (t) setKind(readTab(t));
  }, [searchParams]);

  const isOperator = kind === 'operator';
  const people = (isOperator ? state.operators : state.karigars) || [];
  const activePeople = people.filter((p) => p.status !== 'Left');
  const personWord = isOperator ? 'Operator' : 'Worker';

  const [filter, setFilter] = useState('all');
  const [filterPerson, setFilterPerson] = useState('');
  const today = getTodayString();
  const thisMonth = getCurrentMonth();

  const progress = useMemo(() => selectors.selectTargetProgress(state, kind), [state, kind, selectors]);
  const shown = progress.filter((t) => {
    if (filterPerson && t.personId !== filterPerson) return false;
    if (filter === 'daily') return t.period === 'daily';
    if (filter === 'monthly') return t.period === 'monthly';
    if (filter === 'today') return t.period === 'daily' && t.date === today;
    if (filter === 'month') return t.period === 'monthly' ? t.month === thisMonth : (t.date || '').startsWith(thisMonth);
    return true;
  });
  const doneCount = shown.filter((t) => t.isDone).length;

  // Add / Edit modal
  const emptyForm = () => ({ id: null, personId: '', period: 'daily', date: today, month: thisMonth, targetMeter: '' });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [quickAdd, setQuickAdd] = useState(null); // { name, mobile }
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openModal = (t) => {
    setError('');
    setQuickAdd(null);
    setForm(
      t
        ? { id: t.id, personId: t.personId, period: t.period, date: t.date || today, month: t.month || thisMonth, targetMeter: String(t.target) }
        : emptyForm()
    );
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const res = actions.saveTarget(kind, form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setModalOpen(false);
  };

  const handleQuickAdd = () => {
    const res = isOperator ? actions.saveOperator(quickAdd) : actions.saveKarigar(quickAdd);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError('');
    setForm((f) => ({ ...f, personId: res.id }));
    setQuickAdd(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">Targets</h1>
          <p className="text-base font-medium text-text-muted mt-1">
            Daily and monthly meter targets with live progress
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {isAdmin && (
            <Button icon={Plus} onClick={() => openModal(null)}>
              Add {personWord} Target
            </Button>
          )}
          <HelpButton title="Targets Help" lines={HELP[kind]} />
        </div>
      </div>

      <Tabs
        tabs={[
          { id: 'worker', label: 'Worker Targets', icon: Users, badge: (state.workerTargets || []).length },
          { id: 'operator', label: 'Operator Targets', icon: HardHat, badge: (state.operatorTargets || []).length },
        ]}
        activeTab={kind}
        onChange={(tab) => {
          setKind(tab);
          setFilterPerson('');
          setSearchParams({ tab });
        }}
      />

      <div className="flex flex-wrap items-end gap-3 bg-surface p-3 rounded-card border border-border shadow-soft">
        <PeriodFilter value={filter} onChange={setFilter} options={FILTERS} />
        <Select
          label={personWord}
          className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
          value={filterPerson}
          onChange={(e) => setFilterPerson(e.target.value)}
          placeholder={`All ${personWord}s`}
          options={people.map((p) => ({ value: p.id, label: p.name }))}
        />
      </div>

      <Card
        title={isOperator ? 'Operator Targets' : 'Worker Targets'}
        subtitle={shown.length > 0 ? `${doneCount} of ${shown.length} targets done` : undefined}
      >
        {shown.length === 0 ? (
          <div className="text-center py-8 flex flex-col items-center gap-3">
            <p className="text-lg font-bold text-text-main">No targets found.</p>
            {isAdmin && (
              <Button icon={Plus} onClick={() => openModal(null)}>
                Add first target
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {shown.map((t) => (
              <ProgressCard key={t.id} t={t} isAdmin={isAdmin} onEdit={() => openModal(t)} onDelete={() => setDeleteTarget(t)} />
            ))}
          </div>
        )}
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? `Edit ${personWord} Target` : `Add ${personWord} Target`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex flex-col gap-2">
            <Select
              label={personWord}
              required
              value={form.personId}
              onChange={(e) => setForm({ ...form, personId: e.target.value })}
              placeholder={`Choose ${personWord.toLowerCase()}...`}
              options={activePeople.map((p) => ({ value: p.id, label: p.name }))}
            />
            {!quickAdd ? (
              <button
                type="button"
                onClick={() => setQuickAdd({ name: '', mobile: '' })}
                className="self-start inline-flex items-center gap-1.5 text-base font-bold text-primary hover:underline cursor-pointer"
              >
                <UserPlus className="w-4 h-4" /> + Add new {personWord.toLowerCase()}
              </button>
            ) : (
              <div className="p-3 rounded border-2 border-primary bg-primary-light space-y-3">
                <Input label={`New ${personWord} Name`} value={quickAdd.name} onChange={(e) => setQuickAdd({ ...quickAdd, name: e.target.value })} />
                <Input label="Mobile" value={quickAdd.mobile} onChange={(e) => setQuickAdd({ ...quickAdd, mobile: e.target.value })} placeholder="Optional" />
                <div className="flex gap-2">
                  <Button type="button" icon={Plus} onClick={handleQuickAdd}>
                    Add
                  </Button>
                  <Button type="button" variant="secondary" icon={X} onClick={() => setQuickAdd(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-base font-bold text-text-main">Period</span>
            <BigSwitch
              value={form.period}
              onChange={(p) => setForm({ ...form, period: p })}
              options={[
                { id: 'daily', label: 'Daily', sub: 'Target for one day' },
                { id: 'monthly', label: 'Monthly', sub: 'Target for one month' },
              ]}
            />
          </div>

          {form.period === 'daily' ? (
            <DateBox label="Date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          ) : (
            <Input label="Month" required type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
          )}

          <Input
            label="Target Meter"
            required
            type="number"
            step="0.01"
            min="0"
            value={form.targetMeter}
            onChange={(e) => setForm({ ...form, targetMeter: e.target.value })}
            placeholder="Example: 110"
            helper={isOperator ? 'Total meters from all machines of this operator' : 'Meters this worker should make'}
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
              Save Target
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        message={deleteTarget ? `Remove the target for ${deleteTarget.personName}?` : undefined}
        onConfirm={() => {
          if (deleteTarget) actions.deleteTarget(kind, deleteTarget.id);
        }}
      />
    </div>
  );
}
