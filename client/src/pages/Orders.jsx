import React, { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useStore } from '../store';
import Button from '../components/Button';
import HelpButton from '../components/HelpButton';
import OrdersTab from './orders/OrdersTab';

const HELP = [
  '1. Orders are sorted with nearest delivery dates at the top. Red = Overdue, Amber = Due in 3 days, Green = Delivered.',
  '2. An order can be for Cloth (meters) or Saree (pieces). Broker is optional.',
  '3. Tap "Mark Delivered" or edit Status to mark an order Delivered.',
  '4. Advance received is saved as a money receipt automatically.',
];

export default function Orders() {
  const { isAdmin } = useStore();
  const [searchParams] = useSearchParams();
  const [openNewSignal, setOpenNewSignal] = useState(0);

  const tab = searchParams.get('tab');
  const redirectToStock = tab === 'stock';
  const redirectToDelivery = tab === 'delivery';

  useEffect(() => {
    if (searchParams.get('new') === '1' && isAdmin) {
      setOpenNewSignal((n) => n + 1);
    }
  }, [searchParams, isAdmin]);

  if (redirectToStock) return <Navigate to="/stock?tab=taka" replace />;
  if (redirectToDelivery) return <Navigate to="/delivery-challan" replace />;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-text-main">Orders</h1>
          <p className="text-sm font-medium text-text-muted mt-0.5">
            {isAdmin ? 'Customer orders, urgency tracking and order status' : 'View customer orders and delivery dates'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Button icon={Plus} onClick={() => setOpenNewSignal((n) => n + 1)}>
              New Order
            </Button>
          )}
          <HelpButton title="Orders Help" lines={HELP} />
        </div>
      </div>

      <OrdersTab openNewSignal={openNewSignal} />
    </div>
  );
}
