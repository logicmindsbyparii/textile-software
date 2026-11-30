import React, { useMemo, useState } from 'react';
import { AlertCircle, Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { useStore } from '../../store';
import { canSupervisorEditDate } from '../../store/actions';
import { warpingTypeLabel } from '../../store/selectors';
import { addDays, formatDateDisplay, formatTimeDisplay, getTodayString, isDateInFilter } from '../../utils/dateUtils';
import {
  DEFAULT_BEAM_LICENCE,
  beamEntryAmount,
  calcBeamAmount,
  calcBeamBillableTaka,
  calcBeamTaka,
  formatQty,
  formatRupees,
  round2,
  toWholeTaka,
} from '../../utils/formatters';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ConfirmDialog from '../../components/ConfirmDialog';
import DateBox from '../../components/DateBox';
import Input from '../../components/Input';
import PeriodFilter from '../../components/PeriodFilter';
import RowActionsMenu from '../../components/RowActionsMenu';
import Select from '../../components/Select';
import Table from '../../components/Table';

export default function BeamEntryTab() {
  const { state, currentUser, isAdmin, actions, selectors, showToast } = useStore();
  const today = getTodayString();
  const minDate = isAdmin ? undefined : addDays(today, -Number(state.settings?.supervisorBackdateDays ?? 2));

  const peopleMap = useMemo(() => new Map((state.warpingPeople || []).map((p) => [p.id, p])), [state.warpingPeople]);
  const warpBillMap = useMemo(() => selectors.selectBeamBillMap(state, 'warping'), [state, selectors]);
  const beamBillMap = useMemo(() => selectors.selectBeamBillMap(state, 'beam'), [state, selectors]);
  const activePeople = (state.warpingPeople || []).filter((p) => p.status !== 'Left');
  const defaultLicence = String(Number(state.settings?.beamLicence) > 0 ? state.settings.beamLicence : DEFAULT_BEAM_LICENCE);

  const emptyForm = () => ({
    id: null,
    date: getTodayString(),
    personId: '',
    beamNo: '',
    material: state.yarnQualities?.[0] || '',
    tar: '',
    pano: '',
    meter: '',
    licence: defaultLicence,
    rate: '',
    remarks: '',
  });
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  const [period, setPeriod] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filterPerson, setFilterPerson] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Meter ÷ Licence = full Taka (no decimals); Taka × Rate = Amount
  const autoTaka = calcBeamTaka(form.meter, form.licence);
  const billableTaka = calcBeamBillableTaka(form.meter, form.licence);
  const autoAmount = calcBeamAmount(form.meter, form.licence, form.rate);

  const submit = (addAnother) => {
    setError('');
    const res = actions.saveBeamEntry(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setForm(
      addAnother
        ? { ...emptyForm(), date: form.date, personId: form.personId, material: form.material, licence: form.licence, rate: form.rate }
        : emptyForm()
    );
  };

  const edit = (r) => {
    setError('');
    setForm({
      id: r.id,
      date: r.date,
      personId: r.personId,
      beamNo: r.beamNo,
      material: r.material,
      tar: r.tar !== undefined && r.tar !== null ? String(r.tar) : '',
      pano: r.pano !== undefined && r.pano !== null ? String(r.pano) : '',
      meter: String(r.meter),
      licence: Number(r.licence) > 0 ? String(r.licence) : defaultLicence,
      rate: r.rate !== undefined && r.rate !== null ? String(r.rate) : '',
      remarks: r.remarks || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const decorate = (b) => {
    const rate = round2(b.rate || 0);
    return {
      ...b,
      personName: peopleMap.get(b.personId)?.name || 'Unknown',
      taka: toWholeTaka(b.taka),
      tar: round2(b.tar || 0),
      pano: round2(b.pano || 0),
      licence: round2(b.licence || 0),
      rate,
      amount: beamEntryAmount(b),
      billInfo: [warpBillMap.get(b.id), beamBillMap.get(b.id)].filter(Boolean).join(', ') || '-',
    };
  };

  const todayList = useMemo(
    () =>
      (state.beamEntries || [])
        .filter((b) => b.date === today)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .map(decorate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.beamEntries, today, peopleMap, warpBillMap, beamBillMap]
  );
  const todayByPerson = useMemo(() => {
    const map = new Map();
    todayList.forEach((b) => map.set(b.personName, (map.get(b.personName) || 0) + 1));
    return Array.from(map.entries());
  }, [todayList]);

  const history = useMemo(
    () =>
      (state.beamEntries || [])
        .filter((b) => isDateInFilter(b.date, period, fromDate, toDate))
        .filter((b) => !filterPerson || b.personId === filterPerson)
        .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''))
        .map(decorate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.beamEntries, period, fromDate, toDate, filterPerson, peopleMap, warpBillMap, beamBillMap]
  );
  const historyTaka = round2(history.reduce((s, b) => s + Number(b.taka || 0), 0));
  const historyMeter = round2(history.reduce((s, b) => s + Number(b.meter || 0), 0));
  const historyAmount = round2(history.reduce((s, b) => s + Number(b.amount || 0), 0));

  const baseColumns = [
    { key: 'beamNo', label: 'Beam No', render: (r) => <span className="font-extrabold whitespace-nowrap">{r.beamNo}</span> },
    { key: 'personName', label: 'Person' },
    { key: 'material', label: 'Material' },
    { key: 'taka', label: 'Taka', align: 'right', render: (r) => <span className="whitespace-nowrap">{formatQty(r.taka || 0)}</span> },
    { key: 'tar', label: 'Tar', align: 'right', render: (r) => <span className="whitespace-nowrap">{formatQty(r.tar || 0)}</span> },
    { key: 'pano', label: 'Pano', align: 'right', render: (r) => <span className="whitespace-nowrap">{formatQty(r.pano || 0)}</span> },
    { key: 'meter', label: 'Total Meter', align: 'right', render: (r) => <span className="font-bold whitespace-nowrap">{formatQty(r.meter)} m</span> },
    { key: 'licence', label: 'Licence', align: 'right', render: (r) => <span className="whitespace-nowrap">{r.licence ? formatQty(r.licence) : '-'}</span> },
    { key: 'rate', label: 'Rate', align: 'right', render: (r) => <span className="whitespace-nowrap">{formatRupees(r.rate)}</span> },
    { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-extrabold whitespace-nowrap">{formatRupees(r.amount)}</span> },
  ];

  return (
    <div className="space-y-4">
      <Card
        title={form.id ? `Edit Beam ${form.beamNo}` : 'Daily Beam Entry'}
        subtitle="Enter each beam when it is completed"
        rightAction={
          form.id ? (
            <Button size="sm" variant="secondary" icon={X} onClick={() => { setForm(emptyForm()); setError(''); }}>
              Cancel Edit
            </Button>
          ) : null
        }
      >
        <form
          id="beam-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit(false);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <DateBox
              label="Date"
              required
              value={form.date}
              min={minDate}
              max={today}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              helper={!isAdmin ? `Max ${state.settings?.supervisorBackdateDays ?? 2} days back` : undefined}
            />
            <Select
              label="Person"
              required
              value={form.personId}
              onChange={(e) => setForm({ ...form, personId: e.target.value })}
              placeholder="Choose warping person..."
              options={activePeople.map((p) => ({ value: p.id, label: `${p.name} (${warpingTypeLabel(p.type)})` }))}
              helper={activePeople.length === 0 ? 'Admin must add people in "Warping People" first' : 'Who made this beam?'}
            />
            <Input
              label="Beam Number"
              required
              value={form.beamNo}
              onChange={(e) => setForm({ ...form, beamNo: e.target.value })}
              placeholder="Example: B-108"
              helper="Each beam number can be used only once"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="Material / Yarn Quality"
              required
              value={form.material}
              onChange={(e) => setForm({ ...form, material: e.target.value })}
              placeholder="Choose material..."
              options={state.yarnQualities || []}
            />
            <Input
              label="Total Meter"
              required
              type="number"
              step="0.01"
              min="0"
              value={form.meter}
              onChange={(e) => setForm({ ...form, meter: e.target.value })}
              placeholder="0"
              helper="Total meter on this beam"
            />
            <Input
              label="Licence"
              required
              type="number"
              step="0.01"
              min="0"
              value={form.licence}
              onChange={(e) => setForm({ ...form, licence: e.target.value })}
              placeholder={String(DEFAULT_BEAM_LICENCE)}
              helper={`Meter per Taka (default ${defaultLicence})`}
            />
            <Input
              label="Taka"
              readOnly
              value={formatQty(autoTaka)}
              inputClassName="text-primary"
              helper="Automatic = Meter ÷ Licence"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Input
              label="Rate per Taka (₹)"
              required
              type="number"
              step="0.01"
              min="0"
              value={form.rate}
              onChange={(e) => setForm({ ...form, rate: e.target.value })}
              placeholder="0"
              helper="Price per Taka in rupees"
            />
            <Input
              label="Total Amount"
              readOnly
              value={formatRupees(autoAmount)}
              inputClassName="text-primary"
              helper={`Automatic = ${formatQty(billableTaka)} full Taka × Rate`}
            />
            <Input
              label="Tar"
              type="number"
              step="0.01"
              min="0"
              value={form.tar}
              onChange={(e) => setForm({ ...form, tar: e.target.value })}
              placeholder="0"
            />
            <Input
              label="Pano"
              type="number"
              step="0.01"
              min="0"
              value={form.pano}
              onChange={(e) => setForm({ ...form, pano: e.target.value })}
              placeholder="0"
            />
          </div>
          <Input
            label="Remarks"
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            placeholder="Optional note..."
          />
          {error && (
            <div role="alert" className="p-3 rounded border border-danger bg-bg text-danger text-sm font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" icon={Save} className="w-full sm:w-auto sm:min-w-[160px]">
              {form.id ? 'Update Beam' : 'Save'}
            </Button>
            {!form.id && (
              <Button type="button" variant="soft" icon={Plus} className="w-full sm:w-auto" onClick={() => submit(true)}>
                Save and Add Another
              </Button>
            )}
          </div>
        </form>
      </Card>

      <Card title="Today's Beams" subtitle={`${todayList.length} beams completed today`}>
        <div className="space-y-3">
          {todayByPerson.length > 0 && (
            <div className="bg-primary-light border border-primary rounded p-2.5">
              <div className="text-xs font-extrabold text-primary mb-1.5">Beams completed today:</div>
              <div className="flex flex-wrap gap-1.5">
                {todayByPerson.map(([name, count]) => (
                  <div key={name} className="bg-surface border border-border px-2.5 py-1 rounded text-sm font-bold">
                    {name}: <span className="text-primary font-extrabold">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <Table
            columns={[...baseColumns, { key: 'createdAt', label: 'Time', align: 'right', render: (r) => formatTimeDisplay(r.createdAt) }]}
            data={todayList}
            emptyMessage="No beams entered today yet."
          />
        </div>
      </Card>

      <Card title="Beam History" subtitle="Search, filter, or edit past beams">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 bg-bg p-3 rounded border border-border">
            <PeriodFilter
              value={period}
              onChange={setPeriod}
              fromDate={fromDate}
              toDate={toDate}
              onFromChange={setFromDate}
              onToChange={setToDate}
            />
            <Select
              label="Person"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
              value={filterPerson}
              onChange={(e) => setFilterPerson(e.target.value)}
              placeholder="All People"
              options={(state.warpingPeople || []).map((p) => ({ value: p.id, label: p.name }))}
            />
          </div>
          <Table
            columns={[
              { key: 'date', label: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDateDisplay(r.date)}</span> },
              ...baseColumns,
              ...(isAdmin ? [{ key: 'billInfo', label: 'On Bill' }] : []),
              {
                key: 'actions',
                label: 'Actions',
                align: 'center',
                render: (r) => (
                  <RowActionsMenu
                    ariaLabel={`Actions for beam ${r.beamNo}`}
                    items={[
                      canSupervisorEditDate(r.date, currentUser, state.settings).allowed && {
                        label: 'Edit',
                        icon: Edit3,
                        onClick: () => edit(r),
                      },
                      isAdmin && {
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
            data={history}
            emptyMessage="No beam entries found."
            emptyActionLabel="Add first beam"
            onEmptyAction={() => document.getElementById('beam-form')?.scrollIntoView({ behavior: 'smooth' })}
            footerRow={
              history.length > 0 ? (
                <tr>
                  <td colSpan={4} className="px-2.5 py-2 text-right">
                    {history.length} beams • Total:
                  </td>
                  <td className="px-2.5 py-2 text-right whitespace-nowrap">{formatQty(historyTaka)}</td>
                  <td colSpan={2} />
                  <td className="px-2.5 py-2 text-right text-primary whitespace-nowrap">{formatQty(historyMeter)} m</td>
                  <td colSpan={2} />
                  <td className="px-2.5 py-2 text-right text-primary whitespace-nowrap">{formatRupees(historyAmount)}</td>
                  <td colSpan={isAdmin ? 2 : 1} />
                </tr>
              ) : null
            }
          />
        </div>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        message={deleteTarget ? `Remove beam ${deleteTarget.beamNo}? Warping hisab will change.` : undefined}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = actions.deleteBeamEntry(deleteTarget.id);
          if (!res.ok) showToast(res.error, 'danger');
        }}
      />
    </div>
  );
}
