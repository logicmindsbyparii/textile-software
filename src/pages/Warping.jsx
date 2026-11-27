import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Cylinder, FileText, Receipt, Users, Wallet } from 'lucide-react';
import { useStore } from '../store';
import HelpButton from '../components/HelpButton';
import Tabs from '../components/Tabs';
import BeamEntryTab from './warping/BeamEntryTab';
import WarpBillTab from './warping/WarpBillTab';
import WarpingHisabTab from './warping/WarpingHisabTab';
import WarpingPeopleTab from './warping/WarpingPeopleTab';

const ADMIN_TABS = ['beam', 'warpbill', 'beambill', 'hisab', 'people'];
const SUPERVISOR_TABS = ['beam', 'people'];

const HELP = {
  beam: [
    '1. Pick Date and Person, type the Beam Number, choose Material and type Total Meter. Tap Save.',
    '2. The same Beam Number cannot be saved twice.',
    '3. Party is optional, but a beam needs a party to be put on a bill.',
    '4. "Beams completed today" shows how many beams each person finished today.',
  ],
  warpbill: [
    '1. Warping Bill is for warping work done for a party.',
    '2. Choose the Party (and dates if you want). Tick the beams to include.',
    '3. Total Meter and Amount (Meter × Rate) are automatic. Default rate comes from Settings.',
    '4. A beam can be on only one Warping Bill. Removing a bill makes its beams free again.',
  ],
  beambill: [
    '1. Beam Bill is for beams supplied to a party.',
    '2. Choose the Party, tick the beams, and enter Rate per Meter.',
    '3. A beam can be on only one Beam Bill.',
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
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    const t = valid(searchParams.get('tab'));
    if (t) setActiveTab(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isAdmin]);

  const tabs = [
    { id: 'beam', label: 'Daily Beam Entry', icon: Cylinder },
    ...(isAdmin
      ? [
          { id: 'warpbill', label: 'Warping Bill', icon: FileText, badge: (state.warpingBills || []).length },
          { id: 'beambill', label: 'Beam Bill', icon: Receipt, badge: (state.beamBills || []).length },
          { id: 'hisab', label: 'Warping Hisab', icon: Wallet },
        ]
      : []),
    { id: 'people', label: 'Warping People', icon: Users, badge: (state.warpingPeople || []).length },
  ];

  return (
    <div className="space-y-6">
      <div className={`no-print flex flex-wrap items-start justify-between gap-4`}>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">Warping</h1>
          <p className="text-base font-medium text-text-muted mt-1">
            Daily beams, warping and beam bills, and warping people accounts
          </p>
        </div>
        <HelpButton title="Warping Help" lines={HELP[activeTab] || HELP.beam} />
      </div>

      <div className={printing ? 'no-print' : ''}>
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            setSearchParams({ tab });
          }}
        />
      </div>

      {activeTab === 'beam' && <BeamEntryTab />}
      {activeTab === 'warpbill' && isAdmin && <WarpBillTab key="warping" kind="warping" onPrintingChange={setPrinting} />}
      {activeTab === 'beambill' && isAdmin && <WarpBillTab key="beam" kind="beam" onPrintingChange={setPrinting} />}
      {activeTab === 'hisab' && isAdmin && <WarpingHisabTab />}
      {activeTab === 'people' && <WarpingPeopleTab />}
    </div>
  );
}
