import React, { useMemo, useState } from 'react';
import { AlertCircle, Edit3, Layers, Minus, Plus, Ruler, Save, Trash2, UserPlus, X } from 'lucide-react';
import { useStore } from '../../store';
import { canSupervisorEditDate } from '../../store/actions';
import { addDays, formatDateDisplay, formatTimeDisplay, getTodayString, isDateInFilter } from '../../utils/dateUtils';
import { formatQty, round2 } from '../../utils/formatters';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ConfirmDialog from '../../components/ConfirmDialog';
import DateBox from '../../components/DateBox';
import Input from '../../components/Input';
import PeriodFilter, { BigSwitch } from '../../components/PeriodFilter';
import Select from '../../components/Select';
import Table from '../../components/Table';

const Stepper = ({ label, value, onChange, step, helper, unit }) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-base font-bold text-text-main flex items-center gap-1">
      <span>{label}</span>
      <span className="text-danger font-extrabold">*</span>
    </label>
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={`Decrease ${unit}`}
        onClick={() => onChange(Math.max(0, round2(Number(value || 0) - step)))}
        className="min-w-[46px] min-h-[46px] rounded border-2 border-border bg-bg hover:bg-primary-light hover:border-primary flex items-center justify-center text-text-main cursor-pointer"
      >
        <Minus className="w-6 h-6 stroke-[2.6]" />
      </button>
      <input
        type="number"
        step={step === 1 ? '1' : '0.01'}
        min="0"
        value={value}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-h-[46px] px-4 rounded border-2 border-border focus:border-primary bg-surface text-center text-2xl font-extrabold text-primary"
      />
      <button
        type="button"
        aria-label={`Increase ${unit}`}
        onClick={() => onChange(round2(Number(value || 0) + step))}
        className="min-w-[46px] min-h-[46px] rounded border-2 border-border bg-bg hover:bg-primary-light hover:border-primary flex items-center justify-center text-text-main cursor-pointer"
      >
        <Plus className="w-6 h-6 stroke-[2.6]" />
      </button>
    </div>
    <p className="text-sm font-medium text-text-muted">{helper}</p>
  </div>
);

export default function EnterMeterTab({ onAddKarigar }) {
  const { state, currentUser, isAdmin, actions } = useStore();
  const [mode, setMode] = useState('cloth');
  const isCloth = mode === 'cloth';

  const today = getTodayString();
  const minDate = isAdmin ? undefined : addDays(today, -Number(state.settings?.supervisorBackdateDays ?? 2));

  const activeKarigars = useMemo(() => (state.karigars || []).filter((k) => k.status !== 'Left'), [state.karigars]);
  const karigarMap = useMemo(() => new Map((state.karigars || []).map((k) => [k.id, k])), [state.karigars]);
  const machineMap = useMemo(() => new Map((state.machines || []).map((m) => [m.id, m])), [state.machines]);
  const machineOptions = useMemo(
    () =>
      (state.machines || [])
        .filter((m) => (isCloth ? m.type !== 'Rapier Jacquard' : true))
        .sort((a, b) =>
          isCloth ? 0 : (a.type === 'Rapier Jacquard' ? 0 : 1) - (b.type === 'Rapier Jacquard' ? 0 : 1)
        )
        .map((m) => ({ value: m.id, label: `${m.machineNo} (${m.type})` })),
    [state.machines, isCloth]
  );

  const emptyCloth = () => ({
    id: null,
    date: getTodayString(),
    karigarId: '',
    machineId: '',
    quality: state.clothQualities?.[0] || '',
    meter: 100,
    remarks: '',
  });
  const emptySaree = () => ({
    id: null,
    date: getTodayString(),
    karigarId: '',
    machineId: '',
    designNo: '',
    quality: state.sareeQualities?.[0] || '',
    pieces: 1,
    remarks: '',
  });

  const [cloth, setCloth] = useState(emptyCloth);
  const [saree, setSaree] = useState(emptySaree);
  const form = isCloth ? cloth : saree;
  const setForm = isCloth ? setCloth : setSaree;
  const [formError, setFormError] = useState('');

  const [showNewQuality, setShowNewQuality] = useState(false);
  const [newQualityName, setNewQualityName] = useState('');

  const [periodFilter, setPeriodFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filterKarigarId, setFilterKarigarId] = useState('');
  const [filterQuality, setFilterQuality] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const qualityList = isCloth ? state.clothQualities || [] : state.sareeQualities || [];
  const designSuggestions = useMemo(
    () => Array.from(new Set((state.sareeEntries || []).map((e) => e.designNo).filter(Boolean))),
    [state.sareeEntries]
  );

  const switchMode = (next) => {
    setMode(next);
    setFormError('');
    setShowNewQuality(false);
    setFilterQuality('');
  };

  const handleMachineChange = (machineId) => {
    const machine = machineMap.get(machineId);
    setForm((p) => ({ ...p, machineId, karigarId: p.karigarId || machine?.workerId || '' }));
  };

  const submitEntry = (addAnother) => {
    setFormError('');
    const res = isCloth ? actions.saveKarigarEntry(cloth) : actions.saveSareeEntry(saree);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    if (isCloth) {
      setCloth(addAnother ? { ...emptyCloth(), date: cloth.date, quality: cloth.quality } : emptyCloth());
    } else {
      setSaree(
        addAnother
          ? { ...emptySaree(), date: saree.date, quality: saree.quality, designNo: saree.designNo }
          : emptySaree()
      );
    }
  };

  const handleEdit = (row) => {
    setFormError('');
    if (row.kind === 'saree') {
      setMode('saree');
      setSaree({
        id: row.id,
        date: row.date,
        karigarId: row.karigarId,
        machineId: row.machineId || '',
        designNo: row.designNo,
        quality: row.quality,
        pieces: row.pieces,
        remarks: row.remarks || '',
      });
    } else {
      setMode('cloth');
      setCloth({
        id: row.id,
        date: row.date,
        karigarId: row.karigarId,
        machineId: row.machineId || '',
        quality: row.quality,
        meter: row.meter,
        remarks: row.remarks || '',
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddInlineQuality = () => {
    const res = isCloth ? actions.addClothQuality(newQualityName) : actions.addSareeQuality(newQualityName);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setForm((prev) => ({ ...prev, quality: res.value }));
    setNewQualityName('');
    setShowNewQuality(false);
    setFormError('');
  };

  const decorate = (e, kind) => ({
    ...e,
    kind,
    karigarName: karigarMap.get(e.karigarId)?.name || 'Unknown',
    machineNo: machineMap.get(e.machineId)?.machineNo || '-',
  });

  const source = isCloth ? state.karigarEntries || [] : state.sareeEntries || [];
  const qtyOf = (e) => Number(isCloth ? e.meter : e.pieces) || 0;
  const unit = isCloth ? 'm' : 'pcs';

  const todayList = useMemo(
    () =>
      source
        .filter((e) => e.date === today)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .map((e) => decorate(e, mode)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, today, karigarMap, machineMap, mode]
  );
  const todayTotal = round2(todayList.reduce((s, r) => s + qtyOf(r), 0));
  const todayByKarigar = useMemo(() => {
    const map = new Map();
    todayList.forEach((r) => map.set(r.karigarName, round2((map.get(r.karigarName) || 0) + qtyOf(r))));
    return Array.from(map.entries());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayList]);

  const filteredHistory = useMemo(
    () =>
      source
        .filter((item) => {
          if (!isDateInFilter(item.date, periodFilter, fromDate, toDate)) return false;
          if (filterKarigarId && item.karigarId !== filterKarigarId) return false;
          if (filterQuality && item.quality !== filterQuality) return false;
          return true;
        })
        .sort(
          (a, b) =>
            (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || '')
        )
        .map((e) => decorate(e, mode)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, periodFilter, fromDate, toDate, filterKarigarId, filterQuality, karigarMap, machineMap, mode]
  );
  const historyTotal = round2(filteredHistory.reduce((s, r) => s + qtyOf(r), 0));

  const qtyColumn = {
    key: isCloth ? 'meter' : 'pieces',
    label: isCloth ? 'Meter' : 'Pieces',
    align: 'right',
    render: (r) => (
      <span className="font-extrabold">
        {formatQty(qtyOf(r))} {unit}
      </span>
    ),
  };
  const workColumns = isCloth
    ? [{ key: 'quality', label: 'Cloth Quality' }]
    : [
        { key: 'designNo', label: 'Design No', render: (r) => <span className="font-bold">{r.designNo}</span> },
        { key: 'quality', label: 'Saree Quality' },
      ];

  return (
    <div className="space-y-6">
      <BigSwitch
        value={mode}
        onChange={switchMode}
        options={[
          { id: 'cloth', label: 'Cloth (Meter)', sub: 'Normal cloth production in meters', icon: Ruler },
          { id: 'saree', label: 'Saree (Pieces)', sub: 'Saree production in pieces', icon: Layers },
        ]}
      />

      <Card
        title={
          form.id
            ? isCloth
              ? 'Edit Cloth Meter Entry'
              : 'Edit Saree Entry'
            : isCloth
            ? 'Enter Daily Cloth Meter'
            : 'Enter Daily Saree Pieces'
        }
        subtitle={isCloth ? 'Cloth stock rises automatically when you save' : 'Saree stock rises automatically when you save'}
        rightAction={
          form.id ? (
            <Button
              variant="secondary"
              icon={X}
              onClick={() => {
                setForm(isCloth ? emptyCloth() : emptySaree());
                setFormError('');
              }}
            >
              Cancel Edit
            </Button>
          ) : null
        }
      >
        <form
          id="karigar-form"
          onSubmit={(e) => {
            e.preventDefault();
            submitEntry(false);
          }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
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
              label="Karigar Name"
              required
              value={form.karigarId}
              onChange={(e) => setForm({ ...form, karigarId: e.target.value })}
              placeholder="Choose Karigar..."
              options={activeKarigars.map((k) => ({ value: k.id, label: k.name }))}
              helper={isCloth ? 'Who made this cloth?' : 'Who made these sarees?'}
            />
            <div className="pb-0 md:pb-6">
              <Button
                type="button"
                variant="soft"
                icon={UserPlus}
                fullWidth
                onClick={() => onAddKarigar((id) => setForm((p) => ({ ...p, karigarId: id })))}
              >
                + Add Karigar
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            {!isCloth && (
              <>
                <Input
                  label="Saree Design No"
                  required
                  list="saree-design-list"
                  value={saree.designNo}
                  onChange={(e) => setSaree({ ...saree, designNo: e.target.value })}
                  placeholder="Example: D-501"
                  helper="Type the design number written on the saree"
                />
                <datalist id="saree-design-list">
                  {designSuggestions.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </>
            )}
            <div className="flex flex-col gap-1.5">
              <Select
                label={isCloth ? 'Cloth Quality' : 'Saree Quality'}
                required
                value={form.quality}
                onChange={(e) => setForm({ ...form, quality: e.target.value })}
                placeholder={isCloth ? 'Choose Cloth Quality...' : 'Choose Saree Quality...'}
                options={qualityList}
                helper={isCloth ? 'Cloth Stock rises for this quality' : 'Saree Stock rises for this design and quality'}
              />
              <button
                type="button"
                onClick={() => setShowNewQuality((v) => !v)}
                className="text-left text-sm font-bold text-primary hover:underline cursor-pointer"
              >
                + Add new quality
              </button>
            </div>
            {isCloth ? (
              <Stepper
                label="Meter"
                unit="meter"
                step={5}
                value={cloth.meter}
                onChange={(v) => setCloth((p) => ({ ...p, meter: v }))}
                helper="Tap − or + to change by 5 meters, or type exact meter"
              />
            ) : (
              <Stepper
                label="Pieces"
                unit="pieces"
                step={1}
                value={saree.pieces}
                onChange={(v) => setSaree((p) => ({ ...p, pieces: v }))}
                helper="Tap − or + to change by 1 piece, or type the number"
              />
            )}
          </div>

          {showNewQuality && (
            <div className="p-4 rounded border-2 border-primary bg-primary-light flex flex-wrap items-end gap-3">
              <Input
                label={isCloth ? 'New Cloth Quality Name' : 'New Saree Quality Name'}
                className="flex-1 basis-full sm:basis-auto sm:min-w-[220px]"
                value={newQualityName}
                onChange={(e) => setNewQualityName(e.target.value)}
                placeholder={isCloth ? 'Example: Cotton Check 58"' : 'Example: Silk Jacquard'}
              />
              <Button type="button" icon={Plus} onClick={handleAddInlineQuality}>
                Add Quality
              </Button>
              <Button type="button" variant="secondary" icon={X} onClick={() => setShowNewQuality(false)}>
                Cancel
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Machine"
              value={form.machineId}
              onChange={(e) => handleMachineChange(e.target.value)}
              placeholder="No machine (optional)"
              options={machineOptions}
              helper="Optional. Picking a machine fills its worker if Karigar is empty"
            />
            <Input
              label="Remarks"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="Optional note..."
              helper="Any note about this work"
            />
          </div>

          {formError && (
            <div
              role="alert"
              className="p-4 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2.5"
            >
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" icon={Save} className="w-full sm:w-auto sm:min-w-[180px]">
              {form.id ? 'Update Entry' : 'Save'}
            </Button>
            {!form.id && (
              <Button type="button" variant="soft" icon={Plus} onClick={() => submitEntry(true)}>
                Save and Add Another
              </Button>
            )}
            {form.id && (
              <Button
                type="button"
                variant="secondary"
                icon={X}
                onClick={() => {
                  setForm(isCloth ? emptyCloth() : emptySaree());
                  setFormError('');
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Card>

      <Card
        title={isCloth ? "Today's Cloth List" : "Today's Saree List"}
        subtitle="Entries saved today with live Karigar-wise totals"
      >
        <div className="space-y-4">
          {todayByKarigar.length > 0 && (
            <div className="bg-primary-light border border-primary rounded p-4">
              <div className="text-sm font-extrabold text-primary mb-2">Karigar-wise total today:</div>
              <div className="flex flex-wrap gap-2.5">
                {todayByKarigar.map(([name, q]) => (
                  <div
                    key={name}
                    className="bg-surface border border-border px-3.5 py-1.5 rounded text-base font-bold text-text-main"
                  >
                    {name}:{' '}
                    <span className="text-primary font-extrabold">
                      {formatQty(q)} {unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Table
            columns={[
              { key: 'karigarName', label: 'Karigar' },
              ...workColumns,
              qtyColumn,
              { key: 'machineNo', label: 'Machine' },
              { key: 'createdAt', label: 'Time', align: 'right', render: (r) => formatTimeDisplay(r.createdAt) },
            ]}
            data={todayList}
            emptyMessage={isCloth ? 'No cloth meter entered today yet.' : 'No saree pieces entered today yet.'}
            footerRow={
              todayList.length > 0 ? (
                <tr>
                  <td colSpan={workColumns.length + 1} className="px-4 py-3.5 text-right">
                    Total Today:
                  </td>
                  <td className="px-4 py-3.5 text-right text-primary">
                    {formatQty(todayTotal)} {unit}
                  </td>
                  <td colSpan={2} className="px-4 py-3.5" />
                </tr>
              ) : null
            }
          />
        </div>
      </Card>

      <Card
        title={isCloth ? 'Cloth Work History' : 'Saree Work History'}
        subtitle="Search, filter, or edit past entries"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 bg-bg p-4 rounded border border-border">
            <PeriodFilter
              value={periodFilter}
              onChange={setPeriodFilter}
              fromDate={fromDate}
              toDate={toDate}
              onFromChange={setFromDate}
              onToChange={setToDate}
            />
            <Select
              label="Karigar"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
              value={filterKarigarId}
              onChange={(e) => setFilterKarigarId(e.target.value)}
              placeholder="All Karigars"
              options={(state.karigars || []).map((k) => ({ value: k.id, label: k.name }))}
            />
            <Select
              label="Quality"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
              value={filterQuality}
              onChange={(e) => setFilterQuality(e.target.value)}
              placeholder="All Qualities"
              options={qualityList}
            />
          </div>

          <Table
            columns={[
              { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
              { key: 'karigarName', label: 'Karigar' },
              ...workColumns,
              qtyColumn,
              { key: 'machineNo', label: 'Machine' },
              {
                key: 'actions',
                label: 'Actions',
                align: 'center',
                render: (r) => {
                  const canEdit = canSupervisorEditDate(r.date, currentUser, state.settings).allowed;
                  return (
                    <div className="flex items-center justify-center gap-2">
                      {canEdit && (
                        <Button variant="secondary" icon={Edit3} onClick={() => handleEdit(r)} className="px-3 min-h-[38px]">
                          Edit
                        </Button>
                      )}
                      {isAdmin && (
                        <Button
                          variant="outlineDanger"
                          icon={Trash2}
                          onClick={() => setDeleteTarget(r)}
                          className="px-3 min-h-[38px]"
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  );
                },
              },
            ]}
            data={filteredHistory}
            emptyMessage={isCloth ? 'No cloth work entries found.' : 'No saree work entries found.'}
            emptyActionLabel="Add first entry"
            onEmptyAction={() => document.getElementById('karigar-form')?.scrollIntoView({ behavior: 'smooth' })}
            footerRow={
              filteredHistory.length > 0 ? (
                <tr>
                  <td colSpan={workColumns.length + 2} className="px-4 py-3.5 text-right">
                    Total:
                  </td>
                  <td className="px-4 py-3.5 text-right text-primary">
                    {formatQty(historyTotal)} {unit}
                  </td>
                  <td colSpan={2} className="px-4 py-3.5" />
                </tr>
              ) : null
            }
          />
        </div>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        message={
          deleteTarget?.kind === 'saree'
            ? 'Are you sure you want to remove this saree entry? Saree stock and Karigar hisab will change.'
            : 'Are you sure you want to remove this entry? Cloth stock and Karigar hisab will change.'
        }
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.kind === 'saree') actions.deleteSareeEntry(deleteTarget.id);
          else actions.deleteKarigarEntry(deleteTarget.id);
        }}
      />
    </div>
  );
}
