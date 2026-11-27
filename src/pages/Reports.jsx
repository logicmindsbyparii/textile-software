import React, { useMemo, useState } from 'react';
import {
  Boxes,
  Building2,
  ClipboardList,
  Eye,
  FileDown,
  FileSpreadsheet,
  Layers,
  Package,
  Printer,
  RotateCcw,
  Ruler,
  Wallet,
} from 'lucide-react';
import { useStore } from '../store';
import { formatDateDisplay, isDateInFilter } from '../utils/dateUtils';
import { formatQty, formatRupees, formatRupeesPdf, round2 } from '../utils/formatters';
import { exportTableToExcel } from '../utils/exportExcel';
import { exportTableToPdf } from '../utils/exportPdf';
import Button from '../components/Button';
import Card from '../components/Card';
import DateBox from '../components/DateBox';
import HelpButton from '../components/HelpButton';
import PrintHeader from '../components/PrintHeader';
import Table from '../components/Table';

export default function Reports() {
  const { state, selectors, computed } = useStore();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [previewKey, setPreviewKey] = useState('yarnBought');

  const hasDateFilter = Boolean(fromDate || toDate);
  const dateSubtitle = hasDateFilter
    ? `From: ${fromDate ? formatDateDisplay(fromDate) : 'Start'} To: ${
        toDate ? formatDateDisplay(toDate) : 'Today'
      }`
    : 'All Dates';

  const partyMap = useMemo(
    () => new Map((state.parties || []).map((p) => [p.id, p])),
    [state.parties]
  );
  const karigarMap = useMemo(
    () => new Map((state.karigars || []).map((k) => [k.id, k])),
    [state.karigars]
  );
  const machineMap = useMemo(
    () => new Map((state.machines || []).map((m) => [m.id, m])),
    [state.machines]
  );

  const reportDefinitions = useMemo(() => {
    const yarnBoughtRows = (state.yarnPurchases || [])
      .filter((p) => !hasDateFilter || isDateInFilter(p.date, 'range', fromDate, toDate))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .map((p) => {
        const party = partyMap.get(p.partyId);
        return {
          ...p,
          dateLabel: formatDateDisplay(p.date),
          partyName: party?.name || 'Unknown',
          gst: party?.gst || '-',
        };
      });

    const yarnStockRows = computed.yarnStock.rows;

    const karigarMeterRows = (state.karigarEntries || [])
      .filter((e) => !hasDateFilter || isDateInFilter(e.date, 'range', fromDate, toDate))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .map((e) => ({
        ...e,
        dateLabel: formatDateDisplay(e.date),
        karigarName: karigarMap.get(e.karigarId)?.name || 'Unknown',
        machineNo: machineMap.get(e.machineId)?.machineNo || '-',
      }));

    const sareeProductionRows = (state.sareeEntries || [])
      .filter((e) => !hasDateFilter || isDateInFilter(e.date, 'range', fromDate, toDate))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .map((e) => ({
        ...e,
        dateLabel: formatDateDisplay(e.date),
        karigarName: karigarMap.get(e.karigarId)?.name || 'Unknown',
        machineNo: machineMap.get(e.machineId)?.machineNo || '-',
      }));

    const karigarHisabRows = (state.karigars || []).map((k) => {
      const entries = (state.karigarEntries || []).filter(
        (e) =>
          e.karigarId === k.id &&
          (!hasDateFilter || isDateInFilter(e.date, 'range', fromDate, toDate))
      );
      const txs = (state.karigarTransactions || []).filter(
        (t) =>
          t.karigarId === k.id &&
          (!hasDateFilter || isDateInFilter(t.date, 'range', fromDate, toDate))
      );
      const sareeEntries = (state.sareeEntries || []).filter(
        (e) =>
          e.karigarId === k.id &&
          (!hasDateFilter || isDateInFilter(e.date, 'range', fromDate, toDate))
      );
      const totalMeter = round2(entries.reduce((s, e) => s + Number(e.meter || 0), 0));
      const totalPieces = sareeEntries.reduce((s, e) => s + Number(e.pieces || 0), 0);
      const totalEarning = round2(
        entries.reduce((s, e) => s + Number(e.meter || 0) * Number(e.rateSnapshot || 0), 0) +
          sareeEntries.reduce((s, e) => s + Number(e.pieces || 0) * Number(e.pieceRateSnapshot || 0), 0)
      );
      const advance = round2(
        txs.filter((t) => t.type === 'advance').reduce((s, t) => s + Number(t.amount || 0), 0)
      );
      const paid = round2(
        txs.filter((t) => t.type === 'payment').reduce((s, t) => s + Number(t.amount || 0), 0)
      );
      return {
        id: k.id,
        name: k.name,
        totalMeter,
        totalPieces,
        totalEarning,
        advance,
        paid,
        balance: round2(totalEarning - advance - paid),
      };
    });

    const ordersRows = (state.orders || [])
      .filter((o) => !hasDateFilter || isDateInFilter(o.orderDate, 'range', fromDate, toDate))
      .sort((a, b) => (a.deliveryDate || '').localeCompare(b.deliveryDate || ''))
      .map((o) => {
        const fin = selectors.selectOrderFinancials(o);
        return {
          ...o,
          partyName: partyMap.get(o.partyId)?.name || 'Unknown',
          orderDateLabel: formatDateDisplay(o.orderDate),
          deliveryDateLabel: formatDateDisplay(o.deliveryDate),
          totalAmount: fin.totalAmount,
          balance: fin.balance,
        };
      });

    const clothStockRows = computed.clothStock.rows;

    const partyRows = (state.parties || []).map((p) => {
      const details = selectors.selectPartyDetails(state, p.id);
      return {
        ...p,
        typeLabel: p.type === 'seller' ? 'Yarn Seller' : 'Customer',
        entriesCount: p.type === 'seller' ? details.sellerTotals.count : details.customerTotals.count,
        totalAmount:
          p.type === 'seller'
            ? details.sellerTotals.totalAmount
            : details.customerTotals.totalAmount,
        balance:
          p.type === 'seller'
            ? details.sellerTotals.totalBalance
            : details.customerTotals.totalBalance,
      };
    });

    return [
      {
        key: 'yarnBought',
        title: 'Yarn Bought Report',
        icon: Package,
        subtitle: dateSubtitle,
        rows: yarnBoughtRows,
        columns: [
          { key: 'billNo', label: 'Bill No' },
          { key: 'dateLabel', label: 'Date', excelValue: (r) => r.dateLabel },
          { key: 'partyName', label: 'Party' },
          { key: 'gst', label: 'GST No' },
          { key: 'quality', label: 'Quality' },
          { key: 'kg', label: 'KG', align: 'right', render: (r) => formatQty(r.kg), excelValue: (r) => r.kg },
          { key: 'rate', label: 'Rate', align: 'right', render: (r) => formatRupees(r.rate), pdfValue: (r) => formatRupeesPdf(r.rate), excelValue: (r) => r.rate },
          { key: 'total', label: 'Total', align: 'right', render: (r) => formatRupees(r.total), pdfValue: (r) => formatRupeesPdf(r.total), excelValue: (r) => r.total },
          { key: 'balance', label: 'Balance', align: 'right', render: (r) => formatRupees(r.balance), pdfValue: (r) => formatRupeesPdf(r.balance), excelValue: (r) => r.balance },
        ],
      },
      {
        key: 'yarnStock',
        title: 'Yarn Stock Report',
        icon: Boxes,
        subtitle: 'Live stock (total bought per quality)',
        rows: yarnStockRows,
        columns: [
          { key: 'quality', label: 'Yarn Quality' },
          { key: 'availableKg', label: 'Available KG', align: 'right', render: (r) => `${formatQty(r.availableKg)} KG`, excelValue: (r) => r.availableKg },
          { key: 'isLow', label: 'Stock Level', render: (r) => (r.isLow ? 'Low stock' : 'OK'), pdfValue: (r) => (r.isLow ? 'Low stock' : 'OK'), excelValue: (r) => (r.isLow ? 'Low stock' : 'OK') },
        ],
      },
      {
        key: 'karigarMeter',
        title: 'Karigar Meter Report',
        icon: Ruler,
        subtitle: dateSubtitle,
        rows: karigarMeterRows,
        columns: [
          { key: 'dateLabel', label: 'Date' },
          { key: 'karigarName', label: 'Karigar' },
          { key: 'quality', label: 'Cloth Quality' },
          { key: 'meter', label: 'Meter', align: 'right', render: (r) => `${formatQty(r.meter)} m`, excelValue: (r) => r.meter },
          { key: 'machineNo', label: 'Machine' },
        ],
      },
      {
        key: 'sareeProduction',
        title: 'Saree Production Report',
        icon: Layers,
        subtitle: dateSubtitle,
        rows: sareeProductionRows,
        columns: [
          { key: 'dateLabel', label: 'Date' },
          { key: 'karigarName', label: 'Karigar' },
          { key: 'designNo', label: 'Design No' },
          { key: 'quality', label: 'Saree Quality' },
          { key: 'pieces', label: 'Pieces', align: 'right', render: (r) => `${formatQty(r.pieces)} pcs`, excelValue: (r) => r.pieces },
          { key: 'machineNo', label: 'Machine' },
        ],
      },
      {
        key: 'karigarHisab',
        title: 'Karigar Hisab Report',
        icon: Wallet,
        subtitle: dateSubtitle,
        rows: karigarHisabRows,
        columns: [
          { key: 'name', label: 'Karigar' },
          { key: 'totalMeter', label: 'Total Meter', align: 'right', render: (r) => `${formatQty(r.totalMeter)} m`, excelValue: (r) => r.totalMeter },
          { key: 'totalPieces', label: 'Saree Pieces', align: 'right', render: (r) => `${formatQty(r.totalPieces)} pcs`, excelValue: (r) => r.totalPieces },
          { key: 'totalEarning', label: 'Total Earning', align: 'right', render: (r) => formatRupees(r.totalEarning), pdfValue: (r) => formatRupeesPdf(r.totalEarning), excelValue: (r) => r.totalEarning },
          { key: 'advance', label: 'Advance', align: 'right', render: (r) => formatRupees(r.advance), pdfValue: (r) => formatRupeesPdf(r.advance), excelValue: (r) => r.advance },
          { key: 'paid', label: 'Paid', align: 'right', render: (r) => formatRupees(r.paid), pdfValue: (r) => formatRupeesPdf(r.paid), excelValue: (r) => r.paid },
          { key: 'balance', label: 'Balance to Pay', align: 'right', render: (r) => formatRupees(r.balance), pdfValue: (r) => formatRupeesPdf(r.balance), excelValue: (r) => r.balance },
        ],
      },
      {
        key: 'orders',
        title: 'Orders Report',
        icon: ClipboardList,
        subtitle: dateSubtitle,
        rows: ordersRows,
        columns: [
          { key: 'partyName', label: 'Customer' },
          { key: 'quality', label: 'Cloth Quality' },
          { key: 'requiredMeter', label: 'Required m', align: 'right', render: (r) => formatQty(r.requiredMeter), excelValue: (r) => r.requiredMeter },
          { key: 'deliveredMeter', label: 'Delivered m', align: 'right', render: (r) => formatQty(r.deliveredMeter || 0), excelValue: (r) => r.deliveredMeter || 0 },
          { key: 'deliveryDateLabel', label: 'Deliver By' },
          { key: 'totalAmount', label: 'Total', align: 'right', render: (r) => formatRupees(r.totalAmount), pdfValue: (r) => formatRupeesPdf(r.totalAmount), excelValue: (r) => r.totalAmount },
          { key: 'balance', label: 'Balance', align: 'right', render: (r) => formatRupees(r.balance), pdfValue: (r) => formatRupeesPdf(r.balance), excelValue: (r) => r.balance },
          { key: 'status', label: 'Status' },
        ],
      },
      {
        key: 'clothStock',
        title: 'Taka (Cloth) Stock Report',
        icon: Boxes,
        subtitle: 'Live cloth stock (Made minus Dispatched)',
        rows: clothStockRows,
        columns: [
          { key: 'quality', label: 'Cloth Quality' },
          { key: 'madeMeter', label: 'Total Made', align: 'right', render: (r) => `${formatQty(r.madeMeter)} m`, excelValue: (r) => r.madeMeter },
          { key: 'dispatchedMeter', label: 'Dispatched', align: 'right', render: (r) => `${formatQty(r.dispatchedMeter)} m`, excelValue: (r) => r.dispatchedMeter },
          { key: 'availableMeter', label: 'Available', align: 'right', render: (r) => `${formatQty(r.availableMeter)} m`, excelValue: (r) => r.availableMeter },
        ],
      },
      {
        key: 'sareeStock',
        title: 'Saree Stock Report',
        icon: Layers,
        subtitle: 'Live saree stock in pieces',
        rows: computed.sareeStock.rows,
        columns: [
          { key: 'designNo', label: 'Design No' },
          { key: 'quality', label: 'Saree Quality' },
          { key: 'madePieces', label: 'Made', align: 'right', render: (r) => `${formatQty(r.madePieces)} pcs`, excelValue: (r) => r.madePieces },
          { key: 'dispatchedPieces', label: 'Dispatched', align: 'right', render: (r) => `${formatQty(r.dispatchedPieces)} pcs`, excelValue: (r) => r.dispatchedPieces },
          { key: 'availablePieces', label: 'Available', align: 'right', render: (r) => `${formatQty(r.availablePieces)} pcs`, excelValue: (r) => r.availablePieces },
        ],
      },
      {
        key: 'parties',
        title: 'Party Report',
        icon: Building2,
        subtitle: 'All Yarn Sellers & Customers',
        rows: partyRows,
        columns: [
          { key: 'name', label: 'Party Name' },
          { key: 'typeLabel', label: 'Type' },
          { key: 'mobile', label: 'Mobile' },
          { key: 'gst', label: 'GST No', render: (r) => r.gst || '-' },
          { key: 'city', label: 'City', render: (r) => r.city || '-' },
          { key: 'entriesCount', label: 'Entries', align: 'right' },
          { key: 'totalAmount', label: 'Total ₹', align: 'right', render: (r) => formatRupees(r.totalAmount), pdfValue: (r) => formatRupeesPdf(r.totalAmount), excelValue: (r) => r.totalAmount },
          { key: 'balance', label: 'Balance ₹', align: 'right', render: (r) => formatRupees(r.balance), pdfValue: (r) => formatRupeesPdf(r.balance), excelValue: (r) => r.balance },
        ],
      },
    ];
  }, [state, fromDate, toDate, hasDateFilter, dateSubtitle, partyMap, karigarMap, machineMap, computed, selectors]);

  const activePreview = reportDefinitions.find((r) => r.key === previewKey) || reportDefinitions[0];

  const handlePrintReport = (rep) => {
    setPreviewKey(rep.key);
    setTimeout(() => window.print(), 120);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">Reports</h1>
          <p className="text-base font-medium text-text-muted mt-1">
            Download PDF, Excel, or Print reports made directly from your live factory records
          </p>
        </div>
        <HelpButton
          title="Reports Page Help"
          lines={[
            '1. Pick From and To dates at the top if you want entries only for certain days.',
            '2. Tap Download PDF, Download Excel, or Print on any report card.',
            '3. Tap Preview on any card to read the full report table below before downloading.',
          ]}
        />
      </div>

      {/* Date Filter */}
      <Card className="no-print" title="Date Filter (Optional)" subtitle="Applies to dated reports">
        <div className="flex flex-wrap items-end gap-4">
          <DateBox
            label="From Date"
            className="w-full sm:w-auto sm:min-w-[210px]"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <DateBox
            label="To Date"
            className="w-full sm:w-auto sm:min-w-[210px]"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
          {hasDateFilter && (
            <Button
              variant="secondary"
              icon={RotateCcw}
              onClick={() => {
                setFromDate('');
                setToDate('');
              }}
            >
              Clear Dates
            </Button>
          )}
        </div>
      </Card>

      {/* Report Cards */}
      <div className="no-print grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {reportDefinitions.map((rep) => {
          const Icon = rep.icon;
          const isSelected = rep.key === previewKey;
          return (
            <div
              key={rep.key}
              className={`bg-surface border-2 rounded-card shadow-soft p-5 flex flex-col justify-between gap-4 ${
                isSelected ? 'border-primary' : 'border-border'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded bg-primary-light text-primary flex items-center justify-center flex-shrink-0">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-text-main">{rep.title}</h2>
                      <p className="text-sm font-medium text-text-muted">
                        {rep.rows.length} rows • {rep.subtitle}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  variant="primary"
                  icon={FileDown}
                  onClick={() =>
                    exportTableToPdf({
                      title: rep.title,
                      subtitle: rep.subtitle,
                      columns: rep.columns,
                      rows: rep.rows,
                      filename: `${rep.key}.pdf`,
                    })
                  }
                >
                  Download PDF
                </Button>
                <Button
                  variant="success"
                  icon={FileSpreadsheet}
                  onClick={() =>
                    exportTableToExcel({
                      sheetName: rep.title,
                      columns: rep.columns,
                      rows: rep.rows,
                      filename: `${rep.key}.xlsx`,
                    })
                  }
                >
                  Download Excel
                </Button>
                <Button
                  variant="secondary"
                  icon={Printer}
                  onClick={() => handlePrintReport(rep)}
                >
                  Print
                </Button>
                <Button
                  variant="soft"
                  icon={Eye}
                  onClick={() => setPreviewKey(rep.key)}
                >
                  Preview
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Preview & Printable Section */}
      <div className="print-container">
        <PrintHeader title={activePreview.title} subtitle={activePreview.subtitle} />
        <Card
          title={`Preview: ${activePreview.title}`}
          subtitle={activePreview.subtitle}
        >
          <Table
            columns={activePreview.columns}
            data={activePreview.rows}
            emptyMessage="No saved entries found for this report."
          />
        </Card>
      </div>
    </div>
  );
}
