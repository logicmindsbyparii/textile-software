import React, { useMemo } from 'react';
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
  Truck,
  Package,
  PlusCircle,
  Ruler,
  ShoppingBag,
  Target,
} from 'lucide-react';
import { useStore } from '../store';
import { getLongDateInfo, getTodayString } from '../utils/dateUtils';
import { formatQty, formatRupees } from '../utils/formatters';
import ActionTile from '../components/ActionTile';
import Button from '../components/Button';
import Card from '../components/Card';
import HelpButton from '../components/HelpButton';
import StatTile from '../components/StatTile';
import Table from '../components/Table';

export default function Home() {
  const { state, currentUser, isAdmin, computed } = useStore();
  const navigate = useNavigate();

  const todayInfo = getLongDateInfo(getTodayString());
  const metrics = computed.homeMetrics;

  const karigarMap = useMemo(
    () => new Map((state.karigars || []).map((k) => [k.id, k.name])),
    [state.karigars]
  );

  const todayRows = metrics.todayEntries.map((entry) => ({
    ...entry,
    karigarName: karigarMap.get(entry.karigarId) || 'Unknown',
  }));

  const handleSeeStock = () => navigate('/stock?tab=taka');

  return (
    <div className="space-y-6">
      {/* Greeting & Help */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">
            Hello, {currentUser?.name}
          </h1>
          <p className="text-base font-semibold text-text-muted mt-1">
            {todayInfo.dayName}, {todayInfo.formatted}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
        {!isAdmin && (
          <Button variant="secondary" icon={Target} onClick={() => navigate('/targets')}>
            View Targets
          </Button>
        )}
        <HelpButton
          title="Home Screen Guide"
          lines={[
            '1. Tap any big button at the top to start common daily tasks quickly.',
            '2. Check live factory totals below: today meter, beams, yarn, cloth and saree stock, order urgency and money.',
            '3. Tap "See Stock" to open the Stock page with available cloth meters and saree pieces.',
          ]}
        />
        </div>
      </div>

      {/* BIG ACTION BUTTONS (max 6) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
            label="Make Challan"
            subtext="Send cloth or sarees"
            icon={Truck}
            onClick={() => navigate('/orders?tab=challan')}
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

      {/* 6 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatTile
          label="Today's Total Meter"
          value={`${formatQty(metrics.todayMeter)} m`}
          subtext={`${todayRows.length} entries today • Saree: ${formatQty(metrics.todaySareePieces)} pcs`}
          icon={Ruler}
          tone="primary"
        />
        <StatTile
          label="Yarn Available"
          value={`${formatQty(metrics.yarnAvailableKg)} KG`}
          subtext="Total yarn bought, all qualities"
          icon={Package}
          tone="info"
          onClick={() => navigate('/yarn?tab=stock')}
        />
        <StatTile
          label="Cloth Stock"
          value={`${formatQty(metrics.clothAvailableMeter)} m`}
          subtext="Ready meters in factory"
          icon={Layers}
          tone="success"
          onClick={handleSeeStock}
        />
        <StatTile
          label="Pending Orders"
          value={metrics.pendingOrdersCount}
          subtext="Orders not delivered yet"
          icon={ShoppingBag}
          onClick={() => navigate('/orders')}
        />
        <StatTile
          label="Due in Next 3 Days"
          value={metrics.dueSoonOrdersCount}
          badgeText="Due Soon"
          icon={Clock}
          tone="accent"
          onClick={() => navigate('/orders?filter=due_soon')}
        />
        <StatTile
          label="Overdue Orders"
          value={metrics.overdueOrdersCount}
          badgeText="Overdue"
          icon={AlertCircle}
          tone="danger"
          onClick={() => navigate('/orders')}
        />
        <StatTile
          label="Beams Completed Today"
          value={metrics.beamsToday}
          subtext="From Daily Beam Entry"
          icon={Cylinder}
          onClick={() => navigate('/warping?tab=beam')}
        />
        <StatTile
          label="Saree Pieces Available"
          value={`${formatQty(metrics.sareeAvailablePieces)} pcs`}
          subtext="Made minus dispatched"
          icon={Layers}
          tone="info"
          onClick={() => navigate('/stock?tab=saree')}
        />
        {isAdmin && (
          <>
            <StatTile
              label="Total Money To Receive"
              value={formatRupees(metrics.totalToReceive)}
              subtext="From challans, warping and beam bills"
              icon={ArrowDownCircle}
              tone="success"
              onClick={() => navigate('/money?tab=collection')}
            />
            <StatTile
              label="Total Money To Pay"
              value={formatRupees(metrics.totalToPay)}
              subtext="Yarn bills not paid yet"
              icon={ArrowUpCircle}
              tone="danger"
              onClick={() => navigate('/money?tab=collection')}
            />
          </>
        )}
      </div>

      {/* Today's Karigar Work Small List */}
      <Card
        title="Today's Karigar Work"
        subtitle={`All entries recorded on ${todayInfo.short}`}
        rightAction={
          <Button
            variant="soft"
            icon={PlusCircle}
            onClick={() => navigate('/karigar-work?tab=enter')}
          >
            Enter Meter
          </Button>
        }
      >
        <Table
          columns={[
            { key: 'karigarName', label: 'Karigar' },
            { key: 'quality', label: 'Cloth Quality' },
            {
              key: 'meter',
              label: 'Meter',
              align: 'right',
              render: (r) => <span className="font-extrabold">{formatQty(r.meter)} m</span>,
            },
          ]}
          data={todayRows}
          emptyMessage="No Karigar meter entered today yet."
          emptyActionLabel="Add first entry"
          onEmptyAction={() => navigate('/karigar-work?tab=enter')}
          footerRow={
            todayRows.length > 0 ? (
              <tr>
                <td colSpan={2} className="px-4 py-3.5 text-right">
                  Total Meter Today:
                </td>
                <td className="px-4 py-3.5 text-right text-primary">
                  {formatQty(metrics.todayMeter)} m
                </td>
              </tr>
            ) : null
          }
        />
      </Card>

      {/* Cloth Stock Section (Under Home See Stock button) */}
      <div id="home-cloth-stock">
        <Card
          title="Cloth Stock"
          subtitle="Automatic stock per cloth quality (Made minus Dispatched)"
          rightAction={
            <Button
              variant="secondary"
              icon={Boxes}
              onClick={handleSeeStock}
            >
              Open Stock
            </Button>
          }
        >
          {computed.clothStock.rows.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-lg font-bold text-text-main mb-3">
                No cloth production recorded yet.
              </p>
              <Button icon={PlusCircle} onClick={() => navigate('/karigar-work?tab=enter')}>
                Add first entry
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {computed.clothStock.rows.map((item) => (
                <div
                  key={item.quality}
                  className="bg-bg border-2 border-border rounded-card p-4 flex flex-col gap-2"
                >
                  <div className="text-lg font-extrabold text-text-main">{item.quality}</div>
                  <div className="text-2xl font-extrabold text-primary">
                    {formatQty(item.availableMeter)} m
                  </div>
                  <div className="text-sm font-semibold text-text-muted">Available Stock</div>
                  <div className="pt-2 mt-1 border-t border-border flex justify-between text-sm font-semibold text-text-muted">
                    <span>Made: {formatQty(item.madeMeter)} m</span>
                    <span>Sent: {formatQty(item.dispatchedMeter)} m</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
