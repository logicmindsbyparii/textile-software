import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Cog, Ruler, Users, Wallet } from 'lucide-react';
import { useStore } from '../store';
import HelpButton from '../components/HelpButton';
import Tabs from '../components/Tabs';
import EnterMeterTab from './karigar/EnterMeterTab';
import HisabTab from './karigar/HisabTab';
import KarigarListTab from './karigar/KarigarListTab';
import KarigarModal from './karigar/KarigarModal';
import MachinesTab from './karigar/MachinesTab';

const HELP = {
  enter: [
    '1. Tap "Cloth (Meter)" for cloth or "Saree (Pieces)" for sarees. They are counted separately.',
    '2. Pick Date and Karigar, choose quality, set Meter or Pieces with + / −, then tap Save.',
    '3. Machine is optional. Saving updates stock and Karigar hisab automatically.',
    '4. Use "Save and Add Another" to quickly enter the next worker on the same date.',
  ],
  machines: [
    '1. Each machine shows its type, worker, operator and status (Running or Stopped).',
    '2. Today and This Month show meters made on the machine (saree pieces for Rapier Jacquard).',
    '3. Only Admin can add or edit machines. Supervisor can view.',
  ],
  hisab: [
    '1. Tap "Monthly" to see one month day by day, or "Yearly" to see all 12 months.',
    '2. Earning = Meter × saved meter rate + Saree pieces × saved piece rate. Old rates stay safe.',
    '3. Use "Give Advance" and "Pay Money" to record cash. Balance updates automatically.',
    '4. Print, PDF and Excel buttons are at the top right of the account.',
  ],
  list: [
    '1. Tap "Workers" for karigars or "Operators" for machine operators.',
    '2. Tap "+ Add" to add a new person. Only Admin can edit rates and status.',
    '3. Operators are only records. They do not log in.',
  ],
};

export default function KarigarWork() {
  const { state, isAdmin } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const validTab = (t) => (t === 'enter' || t === 'machines' || t === 'list' || (t === 'hisab' && isAdmin) ? t : null);
  const [activeTab, setActiveTab] = useState(validTab(searchParams.get('tab')) || 'enter');

  useEffect(() => {
    const t = validTab(searchParams.get('tab'));
    if (t) setActiveTab(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isAdmin]);

  // Shared Add / Edit Karigar popup
  const [karigarModal, setKarigarModal] = useState({ open: false, initial: null });
  const afterSaveRef = useRef(null);

  const openKarigar = (initial, afterSave) => {
    afterSaveRef.current = afterSave || null;
    setKarigarModal({ open: true, initial });
  };

  const tabsList = [
    { id: 'enter', label: 'Enter Meter', icon: Ruler },
    { id: 'machines', label: 'Machines', icon: Cog, badge: (state.machines || []).length },
    ...(isAdmin ? [{ id: 'hisab', label: 'Karigar Hisab', icon: Wallet }] : []),
    { id: 'list', label: 'Karigar List', icon: Users, badge: (state.karigars || []).length },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">Karigar Work</h1>
          <p className="text-base font-medium text-text-muted mt-1">
            Record daily cloth meters and saree pieces, machines, and Karigar accounts
          </p>
        </div>
        <HelpButton title="Karigar Work Help" lines={HELP[activeTab] || HELP.enter} />
      </div>

      <Tabs
        tabs={tabsList}
        activeTab={activeTab}
        onChange={(tab) => {
          setActiveTab(tab);
          setSearchParams({ tab });
        }}
      />

      {activeTab === 'enter' && <EnterMeterTab onAddKarigar={(after) => openKarigar(null, after)} />}
      {activeTab === 'machines' && <MachinesTab />}
      {activeTab === 'hisab' && isAdmin && <HisabTab />}
      {activeTab === 'list' && <KarigarListTab onOpenKarigar={(initial) => openKarigar(initial)} />}

      <KarigarModal
        isOpen={karigarModal.open}
        initial={karigarModal.initial}
        onClose={() => setKarigarModal({ open: false, initial: null })}
        onSaved={(id, isNew) => {
          if (isNew && afterSaveRef.current) afterSaveRef.current(id);
          afterSaveRef.current = null;
        }}
      />
    </div>
  );
}
