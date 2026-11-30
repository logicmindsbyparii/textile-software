import React, { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { ClipboardList, PackageCheck, Plus, Truck } from 'lucide-react';
import { useStore } from '../store';
import Button from '../components/Button';
import HelpButton from '../components/HelpButton';
import Tabs from '../components/Tabs';
import ChallanTab from './orders/ChallanTab';
import DeliveryChallanTab from './orders/DeliveryChallanTab';
import OrdersTab from './orders/OrdersTab';

const HELP = {
  orders: [
    '1. Orders are sorted with nearest delivery dates at the top. Red = Overdue, Amber = Due in 3 days, Green = Delivered.',
    '2. An order can be for Cloth (meters) or Saree (pieces). Broker is optional.',
    '3. "Mark Delivered" opens a ready-filled Challan. Stock reduces only when the challan is saved.',
    '4. Advance received is saved as a money receipt automatically.',
  ],
  challan: [
    '1. A Challan is made when cloth or sarees leave the factory. Taka / Saree stock adjusts automatically.',
    '2. Any quantity can be entered even if stock is low or zero.',
    '3. Link an order to update its delivered quantity. Editing or removing a challan corrects stock.',
    '4. Use Print or PDF to give the challan with the goods.',
  ],
  delivery: [
    '1. Delivery Challan is separate from the Challan Bill. It does not change stock, orders or money.',
    '2. Choose the Factory first. Each factory has its own challan numbers and list.',
    '3. Then choose 1. Cloth or 2. Saree. Cloth: type each taka meter and press Enter. Saree: add Design No, Saree Quality, Pieces and Rate rows.',
    '4. Print or PDF gives the Delivery Challan with company details and 5 SrNo / Meter columns.',
    '5. Add or edit factory name, address, GST and PAN in Settings > Factories.',
  ],
};

export default function Orders() {
  const { state, isAdmin } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const readTab = (t) => (t === 'challan' || t === 'delivery' ? t : 'orders');
  const [activeTab, setActiveTab] = useState(readTab(searchParams.get('tab')));
  const [prefillOrder, setPrefillOrder] = useState(null);
  const [openNewSignal, setOpenNewSignal] = useState(0);
  const [printing, setPrinting] = useState(false);
  // Cloth Stock moved to the Stock page (Taka Stock tab)
  const redirectToStock = searchParams.get('tab') === 'stock';

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'orders' || t === 'challan' || t === 'delivery') setActiveTab(t);
    if (searchParams.get('new') === '1' && isAdmin) {
      setActiveTab('orders');
      setOpenNewSignal((n) => n + 1);
    }
  }, [searchParams, isAdmin]);

  if (redirectToStock) return <Navigate to="/stock?tab=taka" replace />;

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-text-main">Orders</h1>
          <p className="text-sm font-medium text-text-muted mt-0.5">
            {isAdmin ? 'Customer orders, delivery urgency and delivery challans' : 'View customer orders, delivery dates and challans'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && activeTab === 'orders' && (
            <Button icon={Plus} onClick={() => setOpenNewSignal((n) => n + 1)}>
              New Order
            </Button>
          )}
          <HelpButton title="Orders Help" lines={HELP[activeTab]} />
        </div>
      </div>

      <div className={printing ? 'no-print' : ''}>
        <Tabs
          tabs={[
            { id: 'orders', label: 'Orders', icon: ClipboardList, badge: (state.orders || []).length },
            { id: 'challan', label: 'Challan', icon: Truck, badge: (state.challans || []).length },
            { id: 'delivery', label: 'Delivery Challan', icon: PackageCheck, badge: (state.deliveryChallans || []).length },
          ]}
          activeTab={activeTab}
          onChange={switchTab}
        />
      </div>

      {activeTab === 'orders' && (
        <OrdersTab
          openNewSignal={openNewSignal}
          onMakeChallan={(order) => {
            setPrefillOrder(order);
            switchTab('challan');
          }}
        />
      )}
      {activeTab === 'challan' && (
        <ChallanTab prefillOrder={prefillOrder} onPrefillUsed={() => setPrefillOrder(null)} onPrintingChange={setPrinting} />
      )}
      {activeTab === 'delivery' && <DeliveryChallanTab onPrintingChange={setPrinting} />}
    </div>
  );
}
