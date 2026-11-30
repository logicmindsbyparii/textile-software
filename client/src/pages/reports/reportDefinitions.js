import {
  Boxes,
  Building2,
  CalendarDays,
  ClipboardList,
  Cylinder,
  FileText,
  Handshake,
  HandCoins,
  Layers,
  BookOpen,
  Package,
  Receipt,
  Ruler,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import * as sel from '../../store/selectors';
import { formatDateDisplay, formatMonthLabel, getTodayString, isDateInFilter } from '../../utils/dateUtils';
import { beamEntryAmount, formatQty, formatRupees, formatRupeesPdf, round2, toWholeTaka } from '../../utils/formatters';

// Column helpers: every column gives a screen value, a PDF value and an Excel value
const txt = (key, label) => ({ key, label });
const date = (key, label = 'Date') => ({
  key,
  label,
  render: (r) => (r[key] ? formatDateDisplay(r[key]) : '-'),
  pdfValue: (r) => (r[key] ? formatDateDisplay(r[key]) : '-'),
  excelValue: (r) => (r[key] ? formatDateDisplay(r[key]) : ''),
});
const money = (key, label) => ({
  key,
  label,
  align: 'right',
  render: (r) => formatRupees(r[key] || 0),
  pdfValue: (r) => formatRupeesPdf(r[key] || 0),
  excelValue: (r) => round2(r[key] || 0),
});
const qty = (key, label, unit) => ({
  key,
  label,
  align: 'right',
  render: (r) => `${formatQty(r[key] || 0)}${unit ? ` ${unit}` : ''}`,
  pdfValue: (r) => `${formatQty(r[key] || 0)}${unit ? ` ${unit}` : ''}`,
  excelValue: (r) => r[key] || 0,
});
const num = (key, label) => ({ key, label, align: 'right', excelValue: (r) => r[key] || 0 });

const sumBy = (rows, key) => round2(rows.reduce((s, r) => s + Number(r[key] || 0), 0));

export const REPORT_GROUPS = ['Production', 'Stock', 'Bills and Orders', 'Salary', 'Money', 'Other'];

export const buildReports = (state, { fromDate, toDate }) => {
  const hasDate = Boolean(fromDate || toDate);
  const inR = (d) => !hasDate || isDateInFilter(d, 'range', fromDate, toDate);
  const range = hasDate
    ? `From ${fromDate ? formatDateDisplay(fromDate) : 'Start'} to ${toDate ? formatDateDisplay(toDate) : 'Today'}`
    : 'All Dates';
  const live = `Live as on ${formatDateDisplay(getTodayString())}`;

  const partyName = new Map((state.parties || []).map((p) => [p.id, p.name]));
  const karigarName = new Map((state.karigars || []).map((k) => [k.id, k.name]));
  const operatorName = new Map((state.operators || []).map((o) => [o.id, o.name]));
  const warpName = new Map((state.warpingPeople || []).map((p) => [p.id, p.name]));

  // ----- Production -----
  const karigarMeterRows = (state.karigarEntries || [])
    .filter((e) => inR(e.date))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .map((e) => ({ ...e, karigarName: karigarName.get(e.karigarId) || 'Unknown', operator: operatorName.get(e.operatorId) || '-' }));

  const sareeRows = (state.sareeEntries || [])
    .filter((e) => inR(e.date))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .map((e) => ({ ...e, karigarName: karigarName.get(e.karigarId) || 'Unknown', operator: operatorName.get(e.operatorId) || '-' }));

  const beamEntryRows = (state.beamEntries || [])
    .filter((b) => inR(b.date))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''))
    .map((b) => {
      const rate = round2(b.rate || 0);
      const meter = round2(b.meter || 0);
      return {
        ...b,
        personName: warpName.get(b.personId) || 'Unknown',
        taka: toWholeTaka(b.taka),
        tar: round2(b.tar || 0),
        pano: round2(b.pano || 0),
        meter,
        rate,
        licence: round2(b.licence || 0),
        amount: beamEntryAmount(b),
      };
    });

  const groupMeters = (keyFn, labelFn) => {
    const map = new Map();
    (state.karigarEntries || []).filter((e) => inR(e.date)).forEach((e) => {
      const k = keyFn(e.date);
      const row = map.get(k) || { id: k, key: k, label: labelFn(k), meter: 0, entries: 0, pieces: 0 };
      row.meter = round2(row.meter + Number(e.meter || 0));
      row.entries += 1;
      map.set(k, row);
    });
    (state.sareeEntries || []).filter((e) => inR(e.date)).forEach((e) => {
      const k = keyFn(e.date);
      const row = map.get(k) || { id: k, key: k, label: labelFn(k), meter: 0, entries: 0, pieces: 0 };
      row.pieces += Number(e.pieces || 0);
      map.set(k, row);
    });
    return Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
  };
  const meterCols = (label) => [txt('label', label), num('entries', 'Cloth Entries'), qty('meter', 'Cloth Meter', 'm'), qty('pieces', 'Saree Pieces', 'pcs')];
  const meterSummary = (rows) => [`Total: ${formatQty(sumBy(rows, 'meter'))} m cloth, ${formatQty(sumBy(rows, 'pieces'))} saree pieces`];

  // ----- Bills -----
  const yarnRows = (state.yarnPurchases || [])
    .filter((p) => inR(p.date))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .map((p) => ({ ...p, partyName: partyName.get(p.partyId) || 'Unknown', gst: (state.parties || []).find((x) => x.id === p.partyId)?.gst || '-' }));
  const warpRows = sel.selectWarpBills(state, 'warping').filter((b) => inR(b.date));
  const beamRows = sel.selectWarpBills(state, 'beam').filter((b) => inR(b.date));
  const challanRows = sel.selectChallans(state).filter((c) => inR(c.date)).map((c) => ({
    ...c,
    itemsText: (c.items || []).map((it) => (it.kind === 'saree' ? `Saree ${it.designNo} ${it.quality} ${it.qty} pcs` : `${it.quality} ${it.qty} m`)).join('; '),
  }));
  const orderRows = sel
    .selectOrders(state)
    .filter((o) => inR(o.orderDate))
    .sort((a, b) => (a.deliveryDate || '').localeCompare(b.deliveryDate || ''))
    .map((o) => {
      const fin = sel.selectOrderFinancials(o);
      const unit = o.itemType === 'saree' ? 'pcs' : 'm';
      return {
        ...o,
        partyName: partyName.get(o.partyId) || 'Unknown',
        item: o.itemType === 'saree' ? `Saree ${o.designNo} ${o.quality}` : o.quality,
        requiredText: `${formatQty(o.requiredMeter)} ${unit}`,
        deliveredText: `${formatQty(o.deliveredMeter)} ${unit}`,
        urgencyText: { overdue: 'OVERDUE', due_soon: 'Due Soon' }[sel.getOrderUrgency(o)] || '',
        totalAmount: fin.totalAmount,
        balance: fin.balance,
      };
    });

  // ----- Salary -----
  const karigarHisabRows = (state.karigars || []).map((k) => {
    const cloth = (state.karigarEntries || []).filter((e) => e.karigarId === k.id && inR(e.date));
    const saree = (state.sareeEntries || []).filter((e) => e.karigarId === k.id && inR(e.date));
    const txs = (state.karigarTransactions || []).filter((t) => t.karigarId === k.id && inR(t.date));
    const earning = round2(
      cloth.reduce((s, e) => s + Number(e.meter || 0) * Number(e.rateSnapshot || 0), 0) +
        saree.reduce((s, e) => s + Number(e.pieces || 0) * Number(e.pieceRateSnapshot || 0), 0)
    );
    const advance = sumBy(txs.filter((t) => t.type === 'advance'), 'amount');
    const paid = sumBy(txs.filter((t) => t.type === 'payment'), 'amount');
    return { id: k.id, name: k.name, meter: sumBy(cloth, 'meter'), pieces: sumBy(saree, 'pieces'), earning, advance, paid, balance: round2(earning - advance - paid) };
  });
  const warpHisabRows = (state.warpingPeople || []).map((p) => {
    const beams = (state.beamEntries || []).filter((b) => b.personId === p.id && inR(b.date));
    const txs = (state.warpingTransactions || []).filter((t) => t.personId === p.id && inR(t.date));
    const earning = sumBy(beams, 'rateSnapshot');
    const advance = sumBy(txs.filter((t) => t.type === 'advance'), 'amount');
    const paid = sumBy(txs.filter((t) => t.type === 'payment'), 'amount');
    return { id: p.id, name: p.name, type: sel.warpingTypeLabel(p.type), beams: beams.length, earning, advance, paid, balance: round2(earning - advance - paid) };
  });
  const salaryYear = (fromDate || toDate || getTodayString()).slice(0, 4);
  const yearlySalaryRows = sel.selectYearlySalary(state, salaryYear);

  // ----- Money -----
  const collectionRows = (kind) =>
    sel.selectCollection(state, kind).rows.filter((r) => Math.abs(r.outstanding) > 0.001).map((r) => ({
      ...r,
      dueText: r.oldestDueDate ? `${formatDateDisplay(r.oldestDueDate)}${r.isOverdue ? ' (OVERDUE)' : ''}` : '-',
    }));
  const yarnColl = collectionRows('yarn');
  const maalColl = collectionRows('maal');
  const brokerRows = sel.selectBrokers(state).map((b) => {
    const ch = b.challans.filter((c) => inR(c.date));
    const pays = b.payments.filter((e) => inR(e.date));
    const business = sumBy(ch, 'amount');
    const earned = round2(ch.reduce((s, c) => s + (c.amount * Number(c.commissionPct || 0)) / 100, 0));
    const paid = sumBy(pays, 'amount');
    return { id: b.id, name: b.name, city: b.city || '-', pct: `${b.commissionPct}%`, challans: ch.length, business, earned, paid, balance: round2(earned - paid) };
  });
  const dayBook = sel.selectDayBook(state, { period: hasDate ? 'range' : 'all', fromDate, toDate });
  const pl = sel.selectProfitLoss(state, hasDate ? 'range' : 'all', fromDate, toDate);
  const plRows = [
    ...pl.income.map((r) => ({ ...r, group: 'Income' })),
    { id: 'ti', group: 'Income', label: 'TOTAL INCOME', amount: pl.totalIncome },
    ...pl.cost.map((r) => ({ ...r, group: 'Cost' })),
    { id: 'tc', group: 'Cost', label: 'TOTAL COST', amount: pl.totalCost },
    { id: 'res', group: pl.result >= 0 ? 'PROFIT' : 'LOSS', label: pl.result >= 0 ? 'PROFIT' : 'LOSS', amount: Math.abs(pl.result) },
  ];

  // ----- Other -----
  const partyRows = (state.parties || []).map((p) => {
    const d = sel.selectPartyDetails(state, p.id);
    return {
      ...p,
      typeLabel: p.type === 'seller' ? 'Yarn Seller' : 'Customer',
      yarnBills: d.purchases.length,
      orders: d.orders.length,
      challans: d.challans.length,
      receipts: d.receipts.length,
    };
  });

  const salaryCols = [money('earning', 'Earning'), money('advance', 'Advance'), money('paid', 'Paid'), money('balance', 'Balance')];

  return [
    // Production
    { key: 'karigarMeter', group: 'Production', title: 'Karigar Meter Report', icon: Ruler, subtitle: range, rows: karigarMeterRows,
      columns: [date('date'), txt('karigarName', 'Karigar'), txt('quality', 'Cloth Quality'), qty('meter', 'Meter', 'm'), txt('operator', 'Operator')],
      summary: [`Total: ${formatQty(sumBy(karigarMeterRows, 'meter'))} m`] },
    { key: 'sareeProduction', group: 'Production', title: 'Saree Production Report', icon: Layers, subtitle: range, rows: sareeRows,
      columns: [date('date'), txt('karigarName', 'Karigar'), txt('designNo', 'Design No'), txt('quality', 'Saree Quality'), qty('pieces', 'Pieces', 'pcs'), txt('operator', 'Operator')],
      summary: [`Total: ${formatQty(sumBy(sareeRows, 'pieces'))} pcs`] },
    { key: 'beamEntries', group: 'Production', title: 'Daily Beam Entry Report', icon: Cylinder, subtitle: range, rows: beamEntryRows,
      columns: [date('date'), txt('beamNo', 'Beam No'), txt('personName', 'Person'), txt('material', 'Material'), qty('taka', 'Taka', ''), qty('tar', 'Tar', ''), qty('pano', 'Pano', ''), qty('meter', 'Total Meter', 'm'), qty('licence', 'Licence', ''), money('rate', 'Rate'), money('amount', 'Amount')],
      summary: [`Total Beams: ${beamEntryRows.length}   Total Meter: ${formatQty(sumBy(beamEntryRows, 'meter'))} m   Total Amount: ${formatRupeesPdf(sumBy(beamEntryRows, 'amount'))}`] },
    (() => { const rows = groupMeters((d) => d, (k) => formatDateDisplay(k)); return { key: 'meterDay', group: 'Production', title: 'Total Meter by Day', icon: CalendarDays, subtitle: range, rows, columns: meterCols('Date'), summary: meterSummary(rows) }; })(),
    (() => { const rows = groupMeters((d) => d.slice(0, 7), (k) => formatMonthLabel(k)); return { key: 'meterMonth', group: 'Production', title: 'Total Meter by Month', icon: CalendarDays, subtitle: range, rows, columns: meterCols('Month'), summary: meterSummary(rows) }; })(),
    (() => { const rows = groupMeters((d) => d.slice(0, 4), (k) => k); return { key: 'meterYear', group: 'Production', title: 'Total Meter by Year', icon: CalendarDays, subtitle: range, rows, columns: meterCols('Year'), summary: meterSummary(rows) }; })(),

    // Stock
    { key: 'yarnStock', group: 'Stock', title: 'Yarn Stock Report', icon: Boxes, subtitle: live, rows: sel.selectYarnStock(state).rows.map((r) => ({ ...r, id: r.quality, level: r.isLow ? 'Low stock' : 'OK' })),
      columns: [txt('quality', 'Yarn Quality'), qty('availableKg', 'Available KG', 'KG'), txt('level', 'Stock Level')] },
    { key: 'takaStock', group: 'Stock', title: 'Taka Stock Report', icon: Boxes, subtitle: live, rows: sel.selectClothStock(state).rows,
      columns: [txt('quality', 'Cloth Quality'), qty('madeMeter', 'Made', 'm'), qty('dispatchedMeter', 'Dispatched', 'm'), qty('availableMeter', 'Available', 'm')] },
    { key: 'sareeStock', group: 'Stock', title: 'Saree Stock Report', icon: Layers, subtitle: live, rows: sel.selectSareeStock(state).rows,
      columns: [txt('designNo', 'Design No'), txt('quality', 'Saree Quality'), qty('madePieces', 'Made', 'pcs'), qty('dispatchedPieces', 'Dispatched', 'pcs'), qty('availablePieces', 'Available', 'pcs')] },

    // Bills and Orders
    { key: 'yarnBills', group: 'Bills and Orders', title: 'Yarn Bills Report', icon: Package, subtitle: range, rows: yarnRows,
      columns: [txt('billNo', 'Bill No'), date('date'), txt('partyName', 'Party'), txt('gst', 'GST No'), txt('quality', 'Quality'), qty('kg', 'KG', 'KG'), money('rate', 'Rate'), money('total', 'Total'), money('paid', 'Paid'), money('balance', 'Balance')],
      summary: [`Total: ${formatRupeesPdf(sumBy(yarnRows, 'total'))}   Balance: ${formatRupeesPdf(sumBy(yarnRows, 'balance'))}`] },
    { key: 'warpingBills', group: 'Bills and Orders', title: 'Warping Bills Report', icon: FileText, subtitle: range, rows: warpRows,
      columns: [txt('billNo', 'Bill No'), date('date'), txt('partyName', 'Party'), txt('beamNumbers', 'Beams'), qty('totalMeter', 'Total Meter', 'm'), money('rate', 'Rate'), money('amount', 'Amount')],
      summary: [`Total: ${formatRupeesPdf(sumBy(warpRows, 'amount'))}`] },
    { key: 'beamBills', group: 'Bills and Orders', title: 'Beam Bills Report', icon: Receipt, subtitle: range, rows: beamRows,
      columns: [txt('billNo', 'Bill No'), date('date'), txt('partyName', 'Party'), txt('beamNumbers', 'Beams'), qty('totalMeter', 'Total Meter', 'm'), money('rate', 'Rate'), money('amount', 'Amount')],
      summary: [`Total: ${formatRupeesPdf(sumBy(beamRows, 'amount'))}`] },
    { key: 'challans', group: 'Bills and Orders', title: 'Challans Report', icon: Truck, subtitle: range, rows: challanRows,
      columns: [txt('challanNo', 'Challan No'), date('date'), txt('partyName', 'Party'), txt('itemsText', 'Items'), qty('totalMeters', 'Meters', 'm'), qty('totalPieces', 'Pieces', 'pcs'), money('basicAmount', 'Basic'), money('totalGst', 'GST'), money('grandTotal', 'Grand Total'), txt('brokerName', 'Broker'), txt('status', 'Status')],
      summary: [`Total: ${formatQty(sumBy(challanRows, 'totalMeters'))} m, ${formatQty(sumBy(challanRows, 'totalPieces'))} pcs | Basic: ${formatRupeesPdf(sumBy(challanRows, 'basicAmount'))} | GST: ${formatRupeesPdf(sumBy(challanRows, 'totalGst'))} | Grand Total: ${formatRupeesPdf(sumBy(challanRows, 'grandTotal'))}`] },
    { key: 'orders', group: 'Bills and Orders', title: 'Orders Report', icon: ClipboardList, subtitle: range, rows: orderRows,
      columns: [txt('partyName', 'Customer'), txt('item', 'Item'), txt('requiredText', 'Required'), txt('deliveredText', 'Delivered'), date('deliveryDate', 'Deliver By'), txt('urgencyText', 'Urgency'), money('totalAmount', 'Total'), money('balance', 'Balance'), txt('status', 'Status')] },

    // Salary
    { key: 'karigarHisab', group: 'Salary', title: 'Karigar Hisab Report', icon: Wallet, subtitle: range, rows: karigarHisabRows,
      columns: [txt('name', 'Karigar'), qty('meter', 'Meter', 'm'), qty('pieces', 'Saree Pieces', 'pcs'), ...salaryCols] },
    { key: 'warpingHisab', group: 'Salary', title: 'Warping Hisab Report', icon: Cylinder, subtitle: range, rows: warpHisabRows,
      columns: [txt('name', 'Person'), txt('type', 'Type'), num('beams', 'Beams Done'), ...salaryCols] },
    { key: 'yearlySalary', group: 'Salary', title: `Yearly Salary ${salaryYear}`, icon: Users, subtitle: `Year ${salaryYear} (year of From date, or this year)`, rows: yearlySalaryRows,
      columns: [txt('name', 'Name'), txt('type', 'Type'), txt('work', 'Work Done'), ...salaryCols],
      summary: [`Total salary earned: ${formatRupeesPdf(sumBy(yearlySalaryRows, 'earning'))}`] },

    // Money
    { key: 'pendingMaal', group: 'Money', title: 'Pending Collection (Maal)', icon: HandCoins, subtitle: live, rows: maalColl,
      columns: [txt('partyName', 'Party'), txt('sources', 'Source'), money('totalBilled', 'Total Billed'), money('settled', 'Received'), money('outstanding', 'Outstanding'), txt('dueText', 'Oldest Due Date')],
      summary: [`Total to receive: ${formatRupeesPdf(sumBy(maalColl.filter((r) => r.outstanding > 0), 'outstanding'))}`] },
    { key: 'pendingYarn', group: 'Money', title: 'Pending Collection (Yarn)', icon: HandCoins, subtitle: live, rows: yarnColl,
      columns: [txt('partyName', 'Party'), money('totalBilled', 'Total Billed'), money('settled', 'Paid'), money('outstanding', 'To Pay'), txt('dueText', 'Oldest Due Date')],
      summary: [`Total to pay: ${formatRupeesPdf(sumBy(yarnColl.filter((r) => r.outstanding > 0), 'outstanding'))}`] },
    { key: 'brokers', group: 'Money', title: 'Broker Report', icon: Handshake, subtitle: range, rows: brokerRows,
      columns: [txt('name', 'Broker'), txt('city', 'City'), txt('pct', 'Commission %'), num('challans', 'Challans'), money('business', 'Business'), money('earned', 'Commission Earned'), money('paid', 'Paid'), money('balance', 'Balance')] },
    { key: 'dayBook', group: 'Money', title: 'Day Book', icon: BookOpen, subtitle: range, rows: dayBook.rows,
      columns: [date('date'), txt('details', 'Details'), txt('party', 'Party / Person'), txt('mode', 'Mode'), money('moneyIn', 'Money In'), money('moneyOut', 'Money Out'), money('balance', 'Balance')],
      summary: [`Money In: ${formatRupeesPdf(dayBook.totalIn)}   Money Out: ${formatRupeesPdf(dayBook.totalOut)}   Net: ${formatRupeesPdf(dayBook.closing)}`] },
    { key: 'profitLoss', group: 'Money', title: 'Profit & Loss', icon: TrendingUp, subtitle: range, rows: plRows,
      columns: [txt('group', 'Type'), txt('label', 'Details'), money('amount', 'Amount')] },

    // Other
    { key: 'parties', group: 'Other', title: 'Party Report', icon: Building2, subtitle: 'All parties', rows: partyRows,
      columns: [txt('name', 'Party Name'), txt('typeLabel', 'Type'), txt('mobile', 'Mobile'), txt('gst', 'GST No'), txt('city', 'City'), num('yarnBills', 'Yarn Bills'), num('orders', 'Orders'), num('challans', 'Challans'), num('receipts', 'Money Entries')] },
  ];
};
