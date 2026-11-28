import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Cylinder, Users, Wallet } from 'lucide-react';
import { useStore } from '../store';
import HelpButton from '../components/HelpButton';
import Tabs from '../components/Tabs';
import BeamEntryTab from './warping/BeamEntryTab';
import WarpingHisabTab from './warping/WarpingHisabTab';
import WarpingPeopleTab from './warping/WarpingPeopleTab';

const ADMIN_TABS = ['beam', 'hisab', 'people'];
const SUPERVISOR_TABS = ['beam', 'people'];

const HELP = {
  beam: [
    '1. Pick Date and Person, type the Beam Number, choose Material, and enter Total Meter and Rate per Meter. Amount is automatic. Tap Save.',
    '2. The same Beam Number cannot be saved twice.',
    '3. "Beams completed today" shows how many beams each person finished today.',
  ],
  hisab: [
    '1. Choose a person and tap Monthly or Yearly.',
    '2. Salary = number of beams completed × the rate per beam saved on each beam.',
    '3. Use "Give Advance" and "Pay Money" to record cash. Balance updates automatically.',
  ],
  people: [
    '1. Warping Masters and Warping Workers are listed here.',
    '2. Only Admin can add people and set their Rate per Beam.',
    '3. These people do not log in to the app.',
  ],
};

export default function Warping() {
  const { state, isAdmin } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const allowed = isAdmin ? ADMIN_TABS : SUPERVISOR_TABS;
  const valid = (t) => (allowed.includes(t) ? t : null);
  const [activeTab, setActiveTab] = useState(valid(searchParams.get('tab')) || 'beam');

  useEffect(() => {
    const t = valid(searchParams.get('tab'));
    if (t) setActiveTab(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isAdmin]);

  const tabs = [
    { id: 'beam', label: 'Daily Beam Entry', icon: Cylinder },
    ...(isAdmin ? [{ id: 'hisab', label: 'Warping Hisab', icon: Wallet }] : []),
    { id: 'people', label: 'Warping People', icon: Users, badge: (state.warpingPeople || []).length },
  ];

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-text-main">Warping</h1>
          <p className="text-sm font-medium text-text-muted mt-0.5">
            Daily beams and warping people accounts
          </p>
        </div>
        <HelpButton title="Warping Help" lines={HELP[activeTab] || HELP.beam} />
      </div>

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(tab) => {
          setActiveTab(tab);
          setSearchParams({ tab });
        }}
      />

      {activeTab === 'beam' && <BeamEntryTab />}
      {activeTab === 'hisab' && isAdmin && <WarpingHisabTab />}
      {activeTab === 'people' && <WarpingPeopleTab />}
    </div>
  );
}
