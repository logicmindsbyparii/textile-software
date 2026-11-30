import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Boxes,
  ClipboardList,
  Clock,
  Cylinder,
  Layers,
  Package,
  PackageCheck,
  Ruler,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../store';
import { getLongDateInfo, getTodayString } from '../utils/dateUtils';
import { formatQty, formatRupees } from '../utils/formatters';
import ActionTile from '../components/ActionTile';
import HelpButton from '../components/HelpButton';
import StatTile from '../components/StatTile';

export default function Home() {
  const { currentUser, isAdmin, computed } = useStore();
  const navigate = useNavigate();

  const todayInfo = getLongDateInfo(getTodayString());
  const metrics = computed.homeMetrics;

  const handleSeeStock = () => navigate('/stock?tab=taka');

  return (
    <div className="space-y-5">
      {/* Greeting & Help */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-text-main leading-tight">
            Hello, {currentUser?.name}
          </h1>
          <p className="text-sm font-semibold text-text-muted mt-0.5">
            {todayInfo.dayName}, {todayInfo.formatted}
          </p>
        </div>
        <HelpButton
          title="Dashboard Guide"
          lines={[
            '1. Tap any big button at the top to start common daily tasks quickly.',
            '2. Check live factory totals below: today meter, beams, yarn, cloth and saree stock, order urgency and money.',
            '3. Tap "See Stock" to open the Stock page with available cloth meters and saree pieces.',
          ]}
        />
      </div>

      {/* BIG ACTION BUTTONS (max 6) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        <ActionTile
          label="Enter Today's Meter"
          subtext="Add Karigar work"
          icon={Ruler}
          highlighted
          onClick={() => navigate('/karigar-work?tab=enter')}
        />
        <ActionTile
          label="Buy Yarn"
          subtext="Add new yarn bill"
          icon={Package}
          highlighted
          onClick={() => navigate('/yarn?tab=bill')}
        />
        <ActionTile
          label="Enter Beam"
          subtext="Daily beam entry"
          icon={Cylinder}
          highlighted
          onClick={() => navigate('/warping?tab=beam')}
        />
        {isAdmin && (
          <ActionTile
            label="Delivery Challan"
            subtext="Make delivery challan & bill"
            icon={PackageCheck}
            onClick={() => navigate('/delivery-challan')}
          />
        )}
        <ActionTile
          label={isAdmin ? 'New Order' : 'View Orders'}
          subtext={isAdmin ? 'Book customer order' : 'Check order delivery dates'}
          icon={ClipboardList}
          onClick={() => navigate(isAdmin ? '/orders?new=1' : '/orders')}
        />
        <ActionTile
          label="See Stock"
          subtext="Check cloth and saree stock"
          icon={Boxes}
          onClick={handleSeeStock}
        />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <StatTile
          size="lg"
          label="Today's Total Meter"
          value={`${formatQty(metrics.todayMeter)} m`}
          subtext={`${metrics.todayEntries.length} entries today • Saree: ${formatQty(metrics.todaySareePieces)} pcs`}
          icon={Ruler}
          tone="primary"
        />
        <StatTile
          size="lg"
          label="Yarn Available"
          value={`${formatQty(metrics.yarnAvailableKg)} KG`}
          subtext="Total yarn bought, all qualities"
          icon={Package}
          tone="info"
          onClick={() => navigate('/yarn?tab=stock')}
        />
        <StatTile
          size="lg"
          label="Cloth Stock"
          value={`${formatQty(metrics.clothAvailableMeter)} m`}
          subtext="Ready meters in factory"
          icon={Layers}
          tone="success"
          onClick={handleSeeStock}
        />
        <StatTile
          size="lg"
          label="Saree Pieces Available"
          value={`${formatQty(metrics.sareeAvailablePieces)} pcs`}
          subtext="Made minus dispatched"
          icon={Layers}
          tone="info"
          onClick={() => navigate('/stock?tab=saree')}
        />
        <StatTile
          size="lg"
          label="Pending Orders"
          value={metrics.pendingOrdersCount}
          subtext="Orders not delivered yet"
          icon={ShoppingBag}
          onClick={() => navigate('/orders')}
        />
        <StatTile
          size="lg"
          label="Due in Next 3 Days"
          value={metrics.dueSoonOrdersCount}
          badgeText="Due Soon"
          icon={Clock}
          tone="accent"
          onClick={() => navigate('/orders?filter=due_soon')}
        />
        <StatTile
          size="lg"
          label="Overdue Orders"
          value={metrics.overdueOrdersCount}
          badgeText="Overdue"
          icon={AlertCircle}
          tone="danger"
          onClick={() => navigate('/orders')}
        />
        <StatTile
          size="lg"
          label="Beams Completed Today"
          value={metrics.beamsToday}
          subtext="From Daily Beam Entry"
          icon={Cylinder}
          onClick={() => navigate('/warping?tab=beam')}
        />
        {isAdmin && (
          <>
            <StatTile
              size="lg"
              label="Total Money To Receive"
              value={formatRupees(metrics.totalToReceive)}
              subtext="From challans, warping and beam bills"
              icon={ArrowDownCircle}
              tone="success"
              className="lg:col-span-2"
              onClick={() => navigate('/money?tab=collection')}
            />
            <StatTile
              size="lg"
              label="Total Money To Pay"
              value={formatRupees(metrics.totalToPay)}
              subtext="Yarn bills not paid yet"
              icon={ArrowUpCircle}
              tone="danger"
              className="lg:col-span-2"
              onClick={() => navigate('/money?tab=collection')}
            />
          </>
        )}
      </div>
    </div>
  );
}
