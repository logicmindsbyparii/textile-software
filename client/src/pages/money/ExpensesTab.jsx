import React, { useMemo, useState } from 'react';
import { AlertCircle, Edit3, Save, Trash2, X } from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, getTodayString, isDateInFilter } from '../../utils/dateUtils';
import { formatRupees, formatRupeesPdf, round2 } from '../../utils/formatters';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ConfirmDialog from '../../components/ConfirmDialog';
import DateBox from '../../components/DateBox';
import ExportBar from '../../components/ExportBar';
import Input from '../../components/Input';
import PeriodFilter from '../../components/PeriodFilter';
import RowActionsMenu from '../../components/RowActionsMenu';
import Select from '../../components/Select';
import Table from '../../components/Table';

export const EXPENSE_CATEGORIES = ['Transport', 'Labour', 'Broker Commission', 'Other'];

export default function ExpensesTab() {
  const { state, actions } = useStore();
  const brokerMap = useMemo(() => new Map((state.brokers || []).map((b) => [b.id, b.name])), [state.brokers]);
  const emptyForm = () => ({ id: null, date: getTodayString(), category: 'Transport', amount: '', mode: 'Cash', brokerId: '', remarks: '' });
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [category, setCategory] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleSave = (e) => {
    e.preventDefault();
    const res = actions.saveExpense(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setForm(emptyForm());
    setError('');
  };

  const rows = useMemo(
    () =>
      (state.expenses || [])
        .filter((x) => isDateInFilter(x.date, period, fromDate, toDate))
        .filter((x) => !category || x.category === category)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .map((x) => ({ ...x, brokerName: brokerMap.get(x.brokerId) || '' })),
    [state.expenses, period, fromDate, toDate, category, brokerMap]
  );
  const total = round2(rows.reduce((s, x) => s + Number(x.amount || 0), 0));
  const byCategory = EXPENSE_CATEGORIES.map((c) => ({
    c,
    amount: round2(rows.filter((x) => x.category === c).reduce((s, x) => s + Number(x.amount || 0), 0)),
  }));

  const columns = [
    { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date), pdfValue: (r) => formatDateDisplay(r.date), excelValue: (r) => formatDateDisplay(r.date) },
    { key: 'category', label: 'Category', render: (r) => (r.brokerName ? `${r.category} (${r.brokerName})` : r.category), pdfValue: (r) => (r.brokerName ? `${r.category} (${r.brokerName})` : r.category), excelValue: (r) => (r.brokerName ? `${r.category} (${r.brokerName})` : r.category) },
    { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-extrabold">{formatRupees(r.amount)}</span>, pdfValue: (r) => formatRupeesPdf(r.amount), excelValue: (r) => r.amount },
    { key: 'mode', label: 'Mode' },
    { key: 'remarks', label: 'Remarks', render: (r) => r.remarks || '-' },
  ];

  return (
    <div className="space-y-4">
      <Card
        title={form.id ? 'Edit Expense' : 'Add Expense'}
        rightAction={
          form.id ? (
            <Button size="sm" variant="secondary" icon={X} onClick={() => { setForm(emptyForm()); setError(''); }}>
              Cancel Edit
            </Button>
          ) : null
        }
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <DateBox label="Date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <Select label="Category" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="" options={EXPENSE_CATEGORIES} />
            <Input label="Amount (₹)" required type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0" />
            <Select label="Mode" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} placeholder="" options={['Cash', 'Bank', 'UPI']} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {form.category === 'Broker Commission' && (
              <Select
                label="Broker"
                required
                value={form.brokerId}
                onChange={(e) => setForm({ ...form, brokerId: e.target.value })}
                placeholder="Choose broker..."
                options={(state.brokers || []).map((b) => ({ value: b.id, label: b.name }))}
              />
            )}
            <Input label="Remarks" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional note" />
          </div>
          {error && (
            <div role="alert" className="p-3 rounded border border-danger bg-bg text-danger text-sm font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <Button type="submit" icon={Save} className="w-full sm:w-auto sm:min-w-[170px]">
            {form.id ? 'Update Expense' : 'Save Expense'}
          </Button>
        </form>
      </Card>

      <Card title="Expenses" subtitle={`Total: ${formatRupees(total)}`} rightAction={<ExportBar title="Expenses" columns={columns} rows={rows} filename="expenses" print={false} summaryLines={[`Total: ${formatRupeesPdf(total)}`]} />}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-2.5 bg-bg p-2.5 rounded border border-border">
            <PeriodFilter
              value={period}
              onChange={setPeriod}
              options={[
                { id: 'all', label: 'All' },
                { id: 'today', label: 'Today' },
                { id: 'month', label: 'This Month' },
                { id: 'year', label: 'This Year' },
                { id: 'range', label: 'Date Range' },
              ]}
              fromDate={fromDate}
              toDate={toDate}
              onFromChange={setFromDate}
              onToChange={setToDate}
            />
            <Select label="Category" className="flex-1 basis-full sm:basis-auto sm:min-w-[170px]" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="All Categories" options={EXPENSE_CATEGORIES} />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {byCategory.map(({ c, amount }) => (
              <div key={c} className="bg-bg border border-border rounded p-2.5">
                <div className="text-xs font-bold text-text-muted">{c}</div>
                <div className="text-base font-extrabold">{formatRupees(amount)}</div>
              </div>
            ))}
          </div>
          <Table
            columns={[
              ...columns,
              {
                key: 'actions',
                label: 'Actions',
                align: 'center',
                render: (r) => (
                  <RowActionsMenu
                    ariaLabel="Actions for expense"
                    items={[
                      {
                        label: 'Edit',
                        icon: Edit3,
                        onClick: () => {
                          setError('');
                          setForm({ ...r, amount: String(r.amount), brokerId: r.brokerId || '' });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        },
                      },
                      {
                        label: 'Remove',
                        icon: Trash2,
                        tone: 'danger',
                        onClick: () => setDeleteTarget(r),
                      },
                    ]}
                  />
                ),
              },
            ]}
            data={rows}
            emptyMessage="No expenses in this period."
          />
        </div>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        message="Remove this expense? Day Book and Profit & Loss will change."
        onConfirm={() => {
          if (deleteTarget) actions.deleteExpense(deleteTarget.id);
        }}
      />
    </div>
  );
}
