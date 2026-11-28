import React, { useMemo, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, Eye, HandCoins, Package, Truck } from 'lucide-react';
import { useStore } from '../../store';
import { formatDateDisplay, getTodayString } from '../../utils/dateUtils';
import { formatRupees, formatRupeesPdf } from '../../utils/formatters';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ExportBar from '../../components/ExportBar';
import Modal from '../../components/Modal';
import PrintHeader from '../../components/PrintHeader';
import StatTile from '../../components/StatTile';
import Table from '../../components/Table';
import { BigSwitch, StatusBadge } from '../../components/PeriodFilter';

export default function CollectionTab({ onReceive }) {
  const { state, selectors } = useStore();
  const [kind, setKind] = useState('maal');
  const [showSettled, setShowSettled] = useState(false);
  const [detail, setDetail] = useState(null);
  const today = getTodayString();

  const maal = useMemo(() => selectors.selectCollection(state, 'maal', today), [state, selectors, today]);
  const yarn = useMemo(() => selectors.selectCollection(state, 'yarn', today), [state, selectors, today]);
  const data = kind === 'maal' ? maal : yarn;
  const rows = data.rows.filter((r) => showSettled || Math.abs(r.outstanding) > 0.001);
  const isMaal = kind === 'maal';

  const columns = [
    { key: 'partyName', label: 'Party', render: (r) => <span className="font-bold">{r.partyName}</span> },
    ...(isMaal ? [{ key: 'sources', label: 'Source' }] : []),
    { key: 'totalBilled', label: 'Total Billed', align: 'right', render: (r) => <span className="whitespace-nowrap">{formatRupees(r.totalBilled)}</span>, pdfValue: (r) => formatRupeesPdf(r.totalBilled), excelValue: (r) => r.totalBilled },
    { key: 'settled', label: isMaal ? 'Received' : 'Paid', align: 'right', render: (r) => <span className="whitespace-nowrap">{formatRupees(r.settled)}</span>, pdfValue: (r) => formatRupeesPdf(r.settled), excelValue: (r) => r.settled },
    {
      key: 'outstanding',
      label: 'Outstanding',
      align: 'right',
      render: (r) => (
        <span className={`font-extrabold whitespace-nowrap ${r.outstanding > 0 ? (isMaal ? 'text-primary' : 'text-danger') : 'text-success'}`}>
          {r.outstanding < 0 ? `${formatRupees(-r.outstanding)} extra` : formatRupees(r.outstanding)}
        </span>
      ),
      pdfValue: (r) => formatRupeesPdf(r.outstanding),
      excelValue: (r) => r.outstanding,
    },
    {
      key: 'oldestDueDate',
      label: 'Oldest Due Date',
      render: (r) =>
        r.oldestDueDate ? (
          <div className="flex flex-col gap-0.5 whitespace-nowrap">
            <span className={r.isOverdue ? 'font-bold text-danger' : ''}>{formatDateDisplay(r.oldestDueDate)}</span>
            {r.isOverdue && <StatusBadge text="Overdue" tone="danger" />}
          </div>
        ) : (
          '-'
        ),
      pdfValue: (r) => (r.oldestDueDate ? `${formatDateDisplay(r.oldestDueDate)}${r.isOverdue ? ' (OVERDUE)' : ''}` : '-'),
      excelValue: (r) => (r.oldestDueDate ? `${formatDateDisplay(r.oldestDueDate)}${r.isOverdue ? ' (OVERDUE)' : ''}` : ''),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'center',
      render: (r) => (
        <div className="no-print flex items-center justify-center gap-1 whitespace-nowrap">
          <Button size="sm" variant="secondary" icon={Eye} onClick={() => setDetail(r)}>
            Details
          </Button>
          {r.outstanding > 0 && (
            <Button
              size="sm"
              variant={isMaal ? 'success' : 'accent'}
              icon={HandCoins}
              onClick={() => onReceive({ direction: isMaal ? 'in' : 'out', partyId: r.partyId, against: kind, amount: r.outstanding })}
            >
              {isMaal ? 'Receive Money' : 'Pay Money'}
            </Button>
          )}
        </div>
      ),
    },
  ];
  const exportColumns = columns.filter((c) => c.key !== 'actions');
  const title = `Party-wise Pending Collection (${isMaal ? 'Maal' : 'Yarn'})`;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatTile label="Total To Receive" value={formatRupees(maal.totalOutstanding)} subtext="From challans, warping and beam bills" icon={ArrowDownCircle} tone="success" />
        <StatTile label="Total To Pay" value={formatRupees(yarn.totalOutstanding)} subtext="Yarn bills not paid yet" icon={ArrowUpCircle} tone="danger" />
      </div>

      <BigSwitch
        value={kind}
        onChange={(k) => setKind(k)}
        options={[
          { id: 'yarn', label: 'Yarn', sub: 'Yarn bills: money To Pay', icon: Package },
          { id: 'maal', label: 'Maal', sub: 'Challans, warping and beam bills: To Receive', icon: Truck },
        ]}
      />

      <div className="print-container">
        <PrintHeader title={title} subtitle={`As on ${formatDateDisplay(today)}`} />
        <Card
          title={title}
          subtitle={isMaal ? 'Money is matched to the oldest bills first. Due date = bill date + credit days (Settings).' : 'Due date from the yarn bill, or bill date + credit days.'}
          rightAction={
            <ExportBar title={title} subtitle={`As on ${formatDateDisplay(today)}`} columns={exportColumns} rows={rows} filename={`pending-collection-${kind}`} />
          }
        >
          <label className="no-print flex items-center gap-2 mb-2.5 text-sm font-semibold cursor-pointer">
            <input type="checkbox" className="w-4 h-4" checked={showSettled} onChange={(e) => setShowSettled(e.target.checked)} />
            Show parties with nothing pending
          </label>
          <Table columns={columns} data={rows} emptyMessage={isMaal ? 'Nothing pending to receive.' : 'Nothing pending to pay.'} rowClassName={(r) => (r.isOverdue ? 'bg-bg' : '')} />
        </Card>
      </div>

      <Modal isOpen={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.partyName || ''} subtitle={detail ? `Outstanding: ${formatRupees(detail.outstanding)}` : ''} maxWidth="max-w-3xl">
        {detail && (
          <div className="space-y-5">
            <div>
              <h4 className="text-lg font-extrabold mb-2">Bills</h4>
              <Table
                columns={[
                  { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                  { key: 'no', label: 'No' },
                  { key: 'source', label: 'Source' },
                  { key: 'dueDate', label: 'Due Date', render: (r) => (r.dueDate ? formatDateDisplay(r.dueDate) : '-') },
                  { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatRupees(r.amount) },
                ]}
                data={detail.bills}
                emptyMessage="No bills."
              />
            </div>
            <div>
              <h4 className="text-lg font-extrabold mb-2">{isMaal ? 'Money Received' : 'Money Paid'}</h4>
              <Table
                columns={[
                  { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date) },
                  { key: 'no', label: 'No' },
                  { key: 'details', label: 'Details' },
                  { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatRupees(r.amount) },
                ]}
                data={detail.money}
                emptyMessage="No money entries yet."
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
