import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, BookOpen, BookUser, HandCoins, Receipt, TrendingUp } from 'lucide-react';
import HelpButton from '../components/HelpButton';
import Tabs from '../components/Tabs';
import CollectionTab from './money/CollectionTab';
import DayBookTab from './money/DayBookTab';
import ExpensesTab from './money/ExpensesTab';
import LedgerTab from './money/LedgerTab';
import ProfitLossTab from './money/ProfitLossTab';
import ReceivePayTab from './money/ReceivePayTab';

const TABS = ['collection', 'receive', 'expenses', 'daybook', 'ledger', 'pnl'];

const HELP = {
  collection: [
    '1. Tap "Maal" to see money to receive from challans, warping bills and beam bills. Tap "Yarn" to see money to pay for yarn bills.',
    '2. Red "Overdue" means the oldest unpaid bill is past its due date.',
    '3. Tap "Receive Money" (or "Pay Money") to open the form already filled for that party.',
    '4. Tap "Details" to see that party\'s bills and money entries.',
  ],
  receive: [
    '1. Tap "Money In" when a party pays us, or "Money Out" when we pay a party.',
    '2. Choose Against: Maal (cloth, saree, warping, beam bills) or Yarn (yarn bills).',
    '3. Each entry gets a number automatically: RC-0001 for money in, PM-0001 for money out.',
  ],
  expenses: [
    '1. Save factory expenses like Transport, Labour and Other.',
    '2. Broker Commission paid from the Brokers page is saved here automatically.',
  ],
  daybook: [
    '1. Day Book shows every rupee in and out, made automatically from your entries.',
    '2. Tap "Cash Book" or "Bank Book" to see only that mode. UPI is counted in Bank.',
    '3. Balance is the running total for the chosen period.',
  ],
  ledger: [
    '1. Choose a party to see all bills and money with that party.',
    '2. Dr means the party has to pay us. Cr means we have to pay the party.',
  ],
  pnl: [
    '1. Choose a period to see Profit or Loss.',
    '2. Income = challans + warping bills + beam bills.',
    '3. Cost = yarn bought + karigar and warping salary earned + expenses (including broker commission).',
  ],
};

export default function Money() {
  const [searchParams, setSearchParams] = useSearchParams();
  const read = (t) => (TABS.includes(t) ? t : 'collection');
  const [activeTab, setActiveTab] = useState(read(searchParams.get('tab')));
  const [prefill, setPrefill] = useState(null);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t) setActiveTab(read(t));
  }, [searchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">Money</h1>
          <p className="text-base font-medium text-text-muted mt-1">Collection, receipts, payments, expenses and accounts</p>
        </div>
        <HelpButton title="Money Help" lines={HELP[activeTab]} />
      </div>

      <Tabs
        tabs={[
          { id: 'collection', label: 'Collection', icon: HandCoins },
          { id: 'receive', label: 'Receive / Pay', icon: ArrowLeftRight },
          { id: 'expenses', label: 'Expenses', icon: Receipt },
          { id: 'daybook', label: 'Day Book', icon: BookOpen },
          { id: 'ledger', label: 'Party Ledger', icon: BookUser },
          { id: 'pnl', label: 'Profit & Loss', icon: TrendingUp },
        ]}
        activeTab={activeTab}
        onChange={switchTab}
      />

      {activeTab === 'collection' && (
        <CollectionTab
          onReceive={(p) => {
            setPrefill(p);
            switchTab('receive');
          }}
        />
      )}
      {activeTab === 'receive' && <ReceivePayTab prefill={prefill} onPrefillUsed={() => setPrefill(null)} />}
      {activeTab === 'expenses' && <ExpensesTab />}
      {activeTab === 'daybook' && <DayBookTab />}
      {activeTab === 'ledger' && <LedgerTab />}
      {activeTab === 'pnl' && <ProfitLossTab />}
    </div>
  );
}
