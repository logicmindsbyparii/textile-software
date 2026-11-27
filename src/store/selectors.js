import { diffDays, getTodayString, isDateInFilter } from '../utils/dateUtils';
import { round2 } from '../utils/formatters';

export const MACHINE_TYPES = ['Normal Power Loom', 'Water Jet Loom', 'Air Jet Loom', 'Rapier Jacquard'];
export const isSareeMachine = (machine) => machine?.type === 'Rapier Jacquard';

const sum = (list, fn) => round2((list || []).reduce((s, item) => s + Number(fn(item) || 0), 0));

// ---------- YARN ----------
// Available KG = total Bought KG (usage is no longer tracked)
export const selectYarnStock = (state) => {
  const bills = state.yarnPurchases || [];
  const qualitySet = new Set(state.yarnQualities || []);
  bills.forEach((p) => p.quality && qualitySet.add(p.quality));

  const rows = Array.from(qualitySet).map((quality) => {
    const boughtKg = sum(bills.filter((p) => p.quality === quality), (p) => p.kg);
    return { quality, boughtKg, availableKg: boughtKg, isLow: boughtKg < 50 };
  });

  const totalAvailableKg = round2(rows.reduce((s, r) => s + r.availableKg, 0));
  return { rows, totalAvailableKg };
};

export const selectPartyWiseYarn = (state) => {
  const map = new Map();
  const partyById = new Map((state.parties || []).map((p) => [p.id, p]));

  (state.yarnPurchases || []).forEach((item) => {
    const key = `${item.partyId}__${item.quality}`;
    const party = partyById.get(item.partyId);
    const existing = map.get(key) || {
      key,
      id: key,
      partyId: item.partyId,
      partyName: party?.name || 'Unknown Party',
      gst: party?.gst || '',
      quality: item.quality,
      kg: 0,
      total: 0,
    };
    existing.kg = round2(existing.kg + Number(item.kg || 0));
    existing.total = round2(existing.total + Number(item.total || 0));
    map.set(key, existing);
  });

  return Array.from(map.values()).sort((a, b) => a.partyName.localeCompare(b.partyName));
};

export const isYarnBillOverdue = (bill, todayStr = getTodayString()) =>
  Boolean(bill?.dueDate) && Number(bill.balance || 0) > 0 && bill.dueDate < todayStr;

// ---------- CLOTH (TAKA) STOCK ----------
// Dispatched = cloth meters on challans (stock is reduced only by challans)
const challanItems = (state, kind, excludeChallanId) =>
  (state.challans || [])
    .filter((c) => c.id !== excludeChallanId)
    .flatMap((c) => (c.items || []).filter((it) => it.kind === kind));

const clothDispatchedFor = (state, quality) =>
  sum(challanItems(state, 'cloth').filter((it) => it.quality === quality), (it) => it.qty);

export const selectClothStock = (state) => {
  const qualitySet = new Set(state.clothQualities || []);
  (state.karigarEntries || []).forEach((e) => e.quality && qualitySet.add(e.quality));
  challanItems(state, 'cloth').forEach((it) => it.quality && qualitySet.add(it.quality));

  const rows = Array.from(qualitySet).map((quality) => {
    const madeMeter = sum(
      (state.karigarEntries || []).filter((e) => e.quality === quality),
      (e) => e.meter
    );
    const dispatchedMeter = clothDispatchedFor(state, quality);
    return {
      id: quality,
      quality,
      madeMeter,
      dispatchedMeter,
      availableMeter: round2(madeMeter - dispatchedMeter),
    };
  });

  return {
    rows,
    totalMadeMeter: round2(rows.reduce((s, r) => s + r.madeMeter, 0)),
    totalDispatchedMeter: round2(rows.reduce((s, r) => s + r.dispatchedMeter, 0)),
    totalAvailableMeter: round2(rows.reduce((s, r) => s + r.availableMeter, 0)),
  };
};

// ---------- SAREE STOCK (fully separate from cloth meters) ----------
export const selectSareeStock = (state) => {
  const map = new Map();
  (state.sareeEntries || []).forEach((e) => {
    const key = `${e.designNo}__${e.quality}`;
    const row = map.get(key) || {
      id: key,
      designNo: e.designNo,
      quality: e.quality,
      madePieces: 0,
      dispatchedPieces: 0,
    };
    row.madePieces += Number(e.pieces || 0);
    map.set(key, row);
  });
  challanItems(state, 'saree').forEach((it) => {
    const key = `${it.designNo}__${it.quality}`;
    const row = map.get(key) || {
      id: key,
      designNo: it.designNo,
      quality: it.quality,
      madePieces: 0,
      dispatchedPieces: 0,
    };
    row.dispatchedPieces += Number(it.qty || 0);
    map.set(key, row);
  });
  const rows = Array.from(map.values())
    .map((r) => ({ ...r, availablePieces: r.madePieces - r.dispatchedPieces }))
    .sort((a, b) => String(a.designNo).localeCompare(String(b.designNo)));

  return {
    rows,
    totalMadePieces: rows.reduce((s, r) => s + r.madePieces, 0),
    totalDispatchedPieces: rows.reduce((s, r) => s + r.dispatchedPieces, 0),
    totalAvailablePieces: rows.reduce((s, r) => s + r.availablePieces, 0),
  };
};

// ---------- PRODUCTION ----------
export const selectProductionSummary = (state) => {
  const today = getTodayString();
  const entries = state.karigarEntries || [];
  const saree = state.sareeEntries || [];
  return {
    todayMeter: sum(entries.filter((e) => e.date === today), (e) => e.meter),
    monthMeter: sum(entries.filter((e) => isDateInFilter(e.date, 'month')), (e) => e.meter),
    yearMeter: sum(entries.filter((e) => isDateInFilter(e.date, 'year')), (e) => e.meter),
    todayPieces: sum(saree.filter((e) => e.date === today), (e) => e.pieces),
    monthPieces: sum(saree.filter((e) => isDateInFilter(e.date, 'month')), (e) => e.pieces),
    yearPieces: sum(saree.filter((e) => isDateInFilter(e.date, 'year')), (e) => e.pieces),
  };
};

// Production per machine for a date filter (meters + saree pieces)
export const selectMachineProduction = (state, periodFilter = 'all', fromDate, toDate) => {
  const inPeriod = (d) => isDateInFilter(d, periodFilter, fromDate, toDate);
  return (state.machines || []).map((m) => {
    const meter = sum(
      (state.karigarEntries || []).filter((e) => e.machineId === m.id && inPeriod(e.date)),
      (e) => e.meter
    );
    const pieces = sum(
      (state.sareeEntries || []).filter((e) => e.machineId === m.id && inPeriod(e.date)),
      (e) => e.pieces
    );
    return { ...m, meter, pieces };
  });
};

// Quick Today + This Month output for each machine
export const selectMachineTodayMonth = (state) => {
  const today = getTodayString();
  const month = today.slice(0, 7);
  return (state.machines || []).map((m) => {
    const cloth = (state.karigarEntries || []).filter((e) => e.machineId === m.id);
    const saree = (state.sareeEntries || []).filter((e) => e.machineId === m.id);
    return {
      ...m,
      todayMeter: sum(cloth.filter((e) => e.date === today), (e) => e.meter),
      monthMeter: sum(cloth.filter((e) => (e.date || '').startsWith(month)), (e) => e.meter),
      todayPieces: sum(saree.filter((e) => e.date === today), (e) => e.pieces),
      monthPieces: sum(saree.filter((e) => (e.date || '').startsWith(month)), (e) => e.pieces),
    };
  });
};

// Day-wise cloth meters for a month (YYYY-MM)
export const selectDayWiseMeters = (state, monthStr) => {
  const map = new Map();
  (state.karigarEntries || [])
    .filter((e) => (e.date || '').startsWith(monthStr))
    .forEach((e) => {
      const row = map.get(e.date) || { id: e.date, date: e.date, meter: 0, entries: 0 };
      row.meter = round2(row.meter + Number(e.meter || 0));
      row.entries += 1;
      map.set(e.date, row);
    });
  (state.sareeEntries || [])
    .filter((e) => (e.date || '').startsWith(monthStr))
    .forEach((e) => {
      const row = map.get(e.date) || { id: e.date, date: e.date, meter: 0, entries: 0 };
      row.pieces = (row.pieces || 0) + Number(e.pieces || 0);
      map.set(e.date, row);
    });
  return Array.from(map.values())
    .map((r) => ({ ...r, pieces: r.pieces || 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));
};

// Quality-wise cloth production in a period
export const selectQualityProduction = (state, periodFilter = 'all', fromDate, toDate) => {
  const stock = selectClothStock(state);
  return stock.rows.map((r) => ({
    ...r,
    periodMeter: sum(
      (state.karigarEntries || []).filter(
        (e) => e.quality === r.quality && isDateInFilter(e.date, periodFilter, fromDate, toDate)
      ),
      (e) => e.meter
    ),
  }));
};

// ---------- ORDERS (overdue logic kept exactly) ----------
export const getOrderUrgency = (order, todayStr = getTodayString()) => {
  if (!order) return 'normal';
  if (order.status === 'Delivered') return 'delivered';
  if (order.status === 'Cancelled') return 'cancelled';
  if (order.deliveryDate && order.deliveryDate < todayStr) return 'overdue';
  const daysLeft = diffDays(todayStr, order.deliveryDate);
  if (daysLeft >= 0 && daysLeft <= 3) return 'due_soon';
  return 'normal';
};

export const selectOrderFinancials = (order) => {
  const required = round2(order.requiredMeter);
  const delivered = round2(order.deliveredMeter || 0);
  const remainingMeter = round2(Math.max(0, required - delivered));
  const rate = round2(order.rate);
  const totalAmount = round2(required * rate);
  const advance = round2(order.advance || 0);
  const balance = round2(totalAmount - advance);
  const isPartlyDelivered =
    delivered > 0 && delivered < required && order.status !== 'Delivered' && order.status !== 'Cancelled';
  return {
    required,
    delivered,
    remainingMeter,
    rate,
    totalAmount,
    advance,
    balance,
    isPartlyDelivered,
  };
};

export const selectHomeMetrics = (state) => {
  const today = getTodayString();
  const yarnStock = selectYarnStock(state);
  const clothStock = selectClothStock(state);

  const todayEntries = (state.karigarEntries || [])
    .filter((e) => e.date === today)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const todayMeter = sum(todayEntries, (e) => e.meter);
  const todaySareePieces = sum(
    (state.sareeEntries || []).filter((e) => e.date === today),
    (e) => e.pieces
  );

  let pendingOrdersCount = 0;
  let dueSoonOrdersCount = 0;
  let overdueOrdersCount = 0;

  (state.orders || []).forEach((order) => {
    const urgency = getOrderUrgency(order, today);
    if (order.status !== 'Delivered' && order.status !== 'Cancelled') {
      pendingOrdersCount += 1;
    }
    if (urgency === 'due_soon') dueSoonOrdersCount += 1;
    if (urgency === 'overdue') overdueOrdersCount += 1;
  });

  const money = selectMoneySummary(state);
  return {
    today,
    todayMeter,
    todaySareePieces,
    beamsToday: (state.beamEntries || []).filter((b) => b.date === today).length,
    sareeAvailablePieces: selectSareeStock(state).totalAvailablePieces,
    totalToReceive: money.totalToReceive,
    totalToPay: money.totalToPay,
    todayEntries,
    yarnAvailableKg: yarnStock.totalAvailableKg,
    clothAvailableMeter: clothStock.totalAvailableMeter,
    pendingOrdersCount,
    dueSoonOrdersCount,
    overdueOrdersCount,
  };
};

// ---------- KARIGAR HISAB ----------
// Earning = meter x saved meter rate + saree pieces x saved piece rate
export const selectKarigarHisab = (state, karigarId, monthStr) => {
  const inMonth = (d) => !monthStr || (d || '').startsWith(monthStr);

  const clothRows = (state.karigarEntries || [])
    .filter((e) => e.karigarId === karigarId && inMonth(e.date))
    .map((e) => {
      const meter = round2(e.meter);
      const rateSnapshot = round2(e.rateSnapshot);
      return {
        ...e,
        kind: 'cloth',
        meter,
        pieces: 0,
        workLabel: e.quality,
        qtyLabel: `${meter} m`,
        rateSnapshot,
        earning: round2(meter * rateSnapshot),
      };
    });

  const sareeRows = (state.sareeEntries || [])
    .filter((e) => e.karigarId === karigarId && inMonth(e.date))
    .map((e) => {
      const pieces = Number(e.pieces || 0);
      const rateSnapshot = round2(e.pieceRateSnapshot);
      return {
        ...e,
        kind: 'saree',
        meter: 0,
        pieces,
        workLabel: `Saree ${e.designNo} (${e.quality})`,
        qtyLabel: `${pieces} pcs`,
        rateSnapshot,
        earning: round2(pieces * rateSnapshot),
      };
    });

  const entries = [...clothRows, ...sareeRows].sort(
    (a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || '').localeCompare(b.createdAt || '')
  );

  const transactions = (state.karigarTransactions || [])
    .filter((t) => t.karigarId === karigarId && inMonth(t.date))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const totalMeter = sum(entries, (e) => e.meter);
  const totalPieces = sum(entries, (e) => e.pieces);
  const totalEarning = sum(entries, (e) => e.earning);
  const advanceGiven = sum(transactions.filter((t) => t.type === 'advance'), (t) => t.amount);
  const paid = sum(transactions.filter((t) => t.type === 'payment'), (t) => t.amount);

  return {
    entries,
    transactions,
    totals: {
      totalMeter,
      totalPieces,
      totalEarning,
      advanceGiven,
      paid,
      balanceToPay: round2(totalEarning - advanceGiven - paid),
    },
  };
};

// 12 month rows for one worker in one year
export const selectKarigarYearly = (state, karigarId, year) => {
  const rows = Array.from({ length: 12 }, (_, i) => {
    const monthStr = `${year}-${String(i + 1).padStart(2, '0')}`;
    const { totals } = selectKarigarHisab(state, karigarId, monthStr);
    return {
      id: monthStr,
      month: monthStr,
      meter: totals.totalMeter,
      pieces: totals.totalPieces,
      earning: totals.totalEarning,
      advance: totals.advanceGiven,
      paid: totals.paid,
      balance: totals.balanceToPay,
    };
  });
  const totals = {
    meter: sum(rows, (r) => r.meter),
    pieces: sum(rows, (r) => r.pieces),
    earning: sum(rows, (r) => r.earning),
    advance: sum(rows, (r) => r.advance),
    paid: sum(rows, (r) => r.paid),
    balance: sum(rows, (r) => r.balance),
  };
  return { rows, totals };
};

// ---------- PARTIES ----------
export const selectPartyDetails = (state, partyId) => {
  const purchases = (state.yarnPurchases || [])
    .filter((p) => p.partyId === partyId)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const orders = (state.orders || [])
    .filter((o) => o.partyId === partyId)
    .sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || ''));

  const sellerTotals = {
    count: purchases.length,
    totalKg: sum(purchases, (p) => p.kg),
    totalAmount: sum(purchases, (p) => p.total),
    totalPaid: sum(purchases, (p) => p.paid),
    totalBalance: sum(purchases, (p) => p.balance),
  };

  const customerTotals = {
    count: orders.length,
    totalMeter: sum(orders, (o) => o.requiredMeter),
    totalAmount: sum(orders, (o) => Number(o.requiredMeter || 0) * Number(o.rate || 0)),
    totalAdvance: sum(orders, (o) => o.advance),
    totalBalance: sum(orders, (o) => Number(o.requiredMeter || 0) * Number(o.rate || 0) - Number(o.advance || 0)),
  };

  const challans = selectChallans(state).filter((c) => c.partyId === partyId);
  const warpingBills = selectWarpBills(state, 'warping').filter((b) => b.partyId === partyId);
  const beamBills = selectWarpBills(state, 'beam').filter((b) => b.partyId === partyId);
  const receipts = (state.receipts || [])
    .filter((r) => r.partyId === partyId)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const warpUsage =
    (state.beamEntries || []).some((b) => b.partyId === partyId) || warpingBills.length > 0 || beamBills.length > 0;

  return {
    purchases,
    orders,
    challans,
    warpingBills,
    beamBills,
    receipts,
    sellerTotals,
    customerTotals,
    hasEntries: purchases.length > 0 || orders.length > 0 || warpUsage || challans.length > 0 || receipts.length > 0,
  };
};

// ---------- WARPING ----------
export const WARPING_TYPES = [
  { value: 'master', label: 'Warping Master' },
  { value: 'worker', label: 'Warping Worker' },
];
export const warpingTypeLabel = (t) => (t === 'master' ? 'Warping Master' : 'Warping Worker');

// Bill totals are always calculated from the beam entries (edit a beam -> bill corrects itself)
export const selectWarpBills = (state, kind) => {
  const list = kind === 'beam' ? state.beamBills || [] : state.warpingBills || [];
  const beamById = new Map((state.beamEntries || []).map((b) => [b.id, b]));
  const partyById = new Map((state.parties || []).map((p) => [p.id, p]));
  return list
    .map((bill) => {
      const beams = (bill.beamIds || []).map((id) => beamById.get(id)).filter(Boolean);
      const totalMeter = sum(beams, (b) => b.meter);
      return {
        ...bill,
        beams,
        beamNumbers: beams.map((b) => b.beamNo).join(', '),
        totalMeter,
        amount: round2(totalMeter * Number(bill.rate || 0)),
        partyName: partyById.get(bill.partyId)?.name || 'Unknown Party',
        party: partyById.get(bill.partyId),
      };
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.billNo).localeCompare(String(a.billNo)));
};

// Map beamId -> bill number, for one kind of bill
export const selectBeamBillMap = (state, kind) => {
  const list = kind === 'beam' ? state.beamBills || [] : state.warpingBills || [];
  const map = new Map();
  list.forEach((bill) => (bill.beamIds || []).forEach((id) => map.set(id, bill.billNo)));
  return map;
};

// Beams that can go on a bill: this party's beams (or beams with no party), not on another bill of this kind
export const selectBillableBeams = (state, kind, partyId, fromDate, toDate, editingBillId) => {
  const list = kind === 'beam' ? state.beamBills || [] : state.warpingBills || [];
  const used = new Set();
  list.forEach((bill) => {
    if (bill.id !== editingBillId) (bill.beamIds || []).forEach((id) => used.add(id));
  });
  return (state.beamEntries || [])
    .filter((b) => !used.has(b.id))
    .filter((b) => !partyId || !b.partyId || b.partyId === partyId)
    .filter((b) => (!fromDate || b.date >= fromDate) && (!toDate || b.date <= toDate))
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || String(a.beamNo).localeCompare(String(b.beamNo)));
};

// Warping hisab: salary = beams completed x saved rate per beam
export const selectWarpingHisab = (state, personId, periodStr) => {
  const inPeriod = (d) => !periodStr || (d || '').startsWith(periodStr);
  const beams = (state.beamEntries || []).filter((b) => b.personId === personId && inPeriod(b.date));

  // Group by date + rate
  const map = new Map();
  beams.forEach((b) => {
    const rate = round2(b.rateSnapshot);
    const key = `${b.date}__${rate}`;
    const row = map.get(key) || { id: key, date: b.date, beams: 0, beamNumbers: [], rate, earning: 0 };
    row.beams += 1;
    row.beamNumbers.push(b.beamNo);
    row.earning = round2(row.earning + rate);
    map.set(key, row);
  });
  const rows = Array.from(map.values())
    .map((r) => ({ ...r, beamNumbers: r.beamNumbers.join(', ') }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const transactions = (state.warpingTransactions || [])
    .filter((t) => t.personId === personId && inPeriod(t.date))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const totalBeams = beams.length;
  const totalEarning = sum(rows, (r) => r.earning);
  const advanceGiven = sum(transactions.filter((t) => t.type === 'advance'), (t) => t.amount);
  const paid = sum(transactions.filter((t) => t.type === 'payment'), (t) => t.amount);
  return {
    rows,
    transactions,
    totals: { totalBeams, totalEarning, advanceGiven, paid, balanceToPay: round2(totalEarning - advanceGiven - paid) },
  };
};

export const selectWarpingYearly = (state, personId, year) => {
  const rows = Array.from({ length: 12 }, (_, i) => {
    const monthStr = `${year}-${String(i + 1).padStart(2, '0')}`;
    const { totals } = selectWarpingHisab(state, personId, monthStr);
    return {
      id: monthStr,
      month: monthStr,
      beams: totals.totalBeams,
      earning: totals.totalEarning,
      advance: totals.advanceGiven,
      paid: totals.paid,
      balance: totals.balanceToPay,
    };
  });
  return {
    rows,
    totals: {
      beams: rows.reduce((s, r) => s + r.beams, 0),
      earning: sum(rows, (r) => r.earning),
      advance: sum(rows, (r) => r.advance),
      paid: sum(rows, (r) => r.paid),
      balance: sum(rows, (r) => r.balance),
    },
  };
};

// ---------- TARGETS ----------
const targetInPeriod = (target, dateStr) =>
  target.period === 'daily' ? dateStr === target.date : (dateStr || '').startsWith(target.month);

// kind: 'worker' (karigar meters) or 'operator' (meters from machines assigned to the operator)
export const selectTargetProgress = (state, kind) => {
  const list = kind === 'operator' ? state.operatorTargets || [] : state.workerTargets || [];
  const people = kind === 'operator' ? state.operators || [] : state.karigars || [];
  const nameById = new Map(people.map((p) => [p.id, p.name]));
  const machinesByOperator = new Map();
  (state.machines || []).forEach((m) => {
    if (!m.operatorId) return;
    if (!machinesByOperator.has(m.operatorId)) machinesByOperator.set(m.operatorId, new Set());
    machinesByOperator.get(m.operatorId).add(m.id);
  });

  return list
    .map((t) => {
      const entries = (state.karigarEntries || []).filter((e) => {
        if (!targetInPeriod(t, e.date)) return false;
        if (kind === 'operator') return machinesByOperator.get(t.personId)?.has(e.machineId) || false;
        return e.karigarId === t.personId;
      });
      const target = round2(t.targetMeter);
      const achieved = sum(entries, (e) => e.meter);
      const remaining = round2(Math.max(0, target - achieved));
      const percent = target > 0 ? Math.round((achieved / target) * 100) : 0;
      return {
        ...t,
        personName: nameById.get(t.personId) || 'Unknown',
        periodLabelKey: t.period === 'daily' ? t.date : t.month,
        target,
        achieved,
        remaining,
        percent,
        isDone: achieved >= target && target > 0,
      };
    })
    .sort(
      (a, b) =>
        String(b.periodLabelKey).localeCompare(String(a.periodLabelKey)) || a.personName.localeCompare(b.personName)
    );
};

// ---------- CHALLANS & ORDERS ----------
export const challanTotals = (challan) => {
  const items = challan?.items || [];
  return {
    totalMeters: sum(items.filter((i) => i.kind === 'cloth'), (i) => i.qty),
    totalPieces: sum(items.filter((i) => i.kind === 'saree'), (i) => i.qty),
    amount: sum(items, (i) => Number(i.qty || 0) * Number(i.rate || 0)),
  };
};

export const selectChallans = (state) => {
  const partyById = new Map((state.parties || []).map((p) => [p.id, p]));
  const brokerById = new Map((state.brokers || []).map((b) => [b.id, b]));
  return (state.challans || [])
    .map((c) => ({
      ...c,
      ...challanTotals(c),
      party: partyById.get(c.partyId),
      partyName: partyById.get(c.partyId)?.name || 'Unknown Party',
      brokerName: brokerById.get(c.brokerId)?.name || '',
    }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.challanNo).localeCompare(String(a.challanNo)));
};

// Available stock maps, optionally ignoring one challan (when editing it)
export const selectAvailableStock = (state, excludeChallanId) => {
  const cloth = new Map();
  (state.karigarEntries || []).forEach((e) => cloth.set(e.quality, (cloth.get(e.quality) || 0) + Number(e.meter || 0)));
  challanItems(state, 'cloth', excludeChallanId).forEach((it) =>
    cloth.set(it.quality, (cloth.get(it.quality) || 0) - Number(it.qty || 0))
  );
  const saree = new Map();
  (state.sareeEntries || []).forEach((e) => {
    const k = `${e.designNo}__${e.quality}`;
    saree.set(k, (saree.get(k) || 0) + Number(e.pieces || 0));
  });
  challanItems(state, 'saree', excludeChallanId).forEach((it) => {
    const k = `${it.designNo}__${it.quality}`;
    saree.set(k, (saree.get(k) || 0) - Number(it.qty || 0));
  });
  cloth.forEach((v, k) => cloth.set(k, round2(v)));
  return { cloth, saree };
};

export const selectOrderDelivered = (state, order) =>
  sum(
    (state.challans || [])
      .filter((c) => c.orderId === order.id)
      .flatMap((c) => (c.items || []).filter((it) => it.kind === (order.itemType || 'cloth'))),
    (it) => it.qty
  );

// Orders with delivered quantity calculated from linked challans
export const selectOrders = (state) =>
  (state.orders || []).map((o) => ({ ...o, deliveredMeter: selectOrderDelivered(state, o) }));

// ---------- BROKERS ----------
export const selectBrokers = (state) => {
  const challans = selectChallans(state);
  return (state.brokers || []).map((b) => {
    const mine = challans.filter((c) => c.brokerId === b.id);
    const totalBusiness = sum(mine, (c) => c.amount);
    const commissionEarned = sum(mine, (c) => (c.amount * Number(c.commissionPct || 0)) / 100);
    const payments = (state.expenses || []).filter((e) => e.category === 'Broker Commission' && e.brokerId === b.id);
    const commissionPaid = sum(payments, (e) => e.amount);
    return {
      ...b,
      challans: mine,
      payments,
      totalBusiness,
      commissionEarned,
      commissionPaid,
      commissionBalance: round2(commissionEarned - commissionPaid),
    };
  });
};

// ---------- MONEY ----------
const addDaysStr = (dateStr, days) => {
  const [y, m, d] = String(dateStr || '').split('-').map(Number);
  if (!y) return '';
  const dt = new Date(y, m - 1, d + Number(days || 0));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

// All maal bills (income from parties): challans + warping bills + beam bills
export const selectMaalBills = (state) => {
  const creditDays = Number(state.settings?.creditDays ?? 30);
  const list = [];
  selectChallans(state).forEach((c) =>
    list.push({ id: c.id, partyId: c.partyId, date: c.date, no: c.challanNo, source: 'Challan', amount: c.amount, dueDate: addDaysStr(c.date, creditDays) })
  );
  selectWarpBills(state, 'warping').forEach((b) =>
    list.push({ id: b.id, partyId: b.partyId, date: b.date, no: b.billNo, source: 'Warping Bill', amount: b.amount, dueDate: addDaysStr(b.date, creditDays) })
  );
  selectWarpBills(state, 'beam').forEach((b) =>
    list.push({ id: b.id, partyId: b.partyId, date: b.date, no: b.billNo, source: 'Beam Bill', amount: b.amount, dueDate: addDaysStr(b.date, creditDays) })
  );
  return list.filter((b) => b.amount > 0);
};

// Party-wise outstanding. kind: 'maal' (to receive) | 'yarn' (to pay)
// Money is applied to the oldest bills first to find the oldest unpaid due date.
export const selectCollection = (state, kind, todayStr = getTodayString()) => {
  const creditDays = Number(state.settings?.creditDays ?? 30);
  const partyById = new Map((state.parties || []).map((p) => [p.id, p]));
  const byParty = new Map();
  const get = (partyId) => {
    if (!byParty.has(partyId)) byParty.set(partyId, { bills: [], money: [] });
    return byParty.get(partyId);
  };

  if (kind === 'yarn') {
    (state.yarnPurchases || []).forEach((y) => {
      const p = get(y.partyId);
      p.bills.push({ id: y.id, date: y.date, no: y.billNo, source: 'Yarn Bill', amount: Number(y.total || 0), dueDate: y.dueDate || addDaysStr(y.date, creditDays) });
      if (Number(y.paid) > 0) p.money.push({ id: `${y.id}-paid`, date: y.date, no: y.billNo, details: 'Paid with bill', amount: Number(y.paid) });
    });
    (state.receipts || [])
      .filter((r) => r.direction === 'out' && r.against === 'yarn')
      .forEach((r) => get(r.partyId).money.push({ id: r.id, date: r.date, no: r.no, details: `${r.mode} payment`, amount: Number(r.amount || 0) }));
  } else {
    selectMaalBills(state).forEach((b) => get(b.partyId).bills.push(b));
    (state.receipts || [])
      .filter((r) => r.direction === 'in' && r.against === 'maal')
      .forEach((r) => get(r.partyId).money.push({ id: r.id, date: r.date, no: r.no, details: r.orderId ? 'Order advance' : `${r.mode} receipt`, amount: Number(r.amount || 0) }));
  }

  const rows = [];
  byParty.forEach((p, partyId) => {
    const totalBilled = sum(p.bills, (b) => b.amount);
    const settled = sum(p.money, (m) => m.amount);
    const outstanding = round2(totalBilled - settled);
    let pool = settled;
    let oldestDueDate = '';
    [...p.bills]
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .forEach((b) => {
        if (oldestDueDate) return;
        if (pool >= b.amount - 0.001) pool -= b.amount;
        else oldestDueDate = b.dueDate;
      });
    if (totalBilled === 0 && settled === 0) return;
    rows.push({
      id: partyId,
      partyId,
      partyName: partyById.get(partyId)?.name || 'Unknown Party',
      sources: Array.from(new Set(p.bills.map((b) => b.source))).join(', ') || '-',
      totalBilled,
      settled,
      outstanding,
      oldestDueDate: outstanding > 0 ? oldestDueDate : '',
      isOverdue: outstanding > 0 && Boolean(oldestDueDate) && oldestDueDate < todayStr,
      bills: [...p.bills].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
      money: [...p.money].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    });
  });
  rows.sort((a, b) => b.outstanding - a.outstanding);
  return {
    rows,
    totalOutstanding: sum(rows.filter((r) => r.outstanding > 0), (r) => r.outstanding),
  };
};

export const selectMoneySummary = (state) => ({
  totalToReceive: selectCollection(state, 'maal').totalOutstanding,
  totalToPay: selectCollection(state, 'yarn').totalOutstanding,
});

const modeGroup = (mode) => (mode === 'Cash' ? 'Cash' : 'Bank');

// Every money movement, built automatically from saved entries
export const selectDayBook = (state, { modeFilter = 'all', period = 'all', fromDate, toDate } = {}) => {
  const partyById = new Map((state.parties || []).map((p) => [p.id, p.name]));
  const karigarById = new Map((state.karigars || []).map((k) => [k.id, k.name]));
  const warpById = new Map((state.warpingPeople || []).map((p) => [p.id, p.name]));
  const brokerById = new Map((state.brokers || []).map((b) => [b.id, b.name]));
  const list = [];
  (state.yarnPurchases || []).forEach((y) => {
    if (Number(y.paid) > 0)
      list.push({ id: `${y.id}-paid`, date: y.date, details: `Yarn bill ${y.billNo} paid`, party: partyById.get(y.partyId) || '-', mode: 'Cash', moneyIn: 0, moneyOut: Number(y.paid), at: y.createdAt });
  });
  (state.receipts || []).forEach((r) =>
    list.push({
      id: r.id,
      date: r.date,
      details: `${r.direction === 'in' ? 'Received' : 'Paid'} ${r.no} (${r.against === 'yarn' ? 'Yarn' : 'Maal'})${r.orderId ? ' - order advance' : ''}`,
      party: partyById.get(r.partyId) || '-',
      mode: r.mode || 'Cash',
      moneyIn: r.direction === 'in' ? Number(r.amount) : 0,
      moneyOut: r.direction === 'out' ? Number(r.amount) : 0,
      at: r.createdAt,
    })
  );
  (state.expenses || []).forEach((e) =>
    list.push({
      id: e.id,
      date: e.date,
      details: `Expense: ${e.category}${e.brokerId ? ` (${brokerById.get(e.brokerId) || 'Broker'})` : ''}`,
      party: e.remarks || '-',
      mode: e.mode || 'Cash',
      moneyIn: 0,
      moneyOut: Number(e.amount),
      at: e.createdAt,
    })
  );
  (state.karigarTransactions || []).forEach((t) =>
    list.push({ id: t.id, date: t.date, details: `Karigar ${t.type === 'advance' ? 'advance' : 'salary'}`, party: karigarById.get(t.karigarId) || '-', mode: 'Cash', moneyIn: 0, moneyOut: Number(t.amount), at: t.createdAt })
  );
  (state.warpingTransactions || []).forEach((t) =>
    list.push({ id: t.id, date: t.date, details: `Warping ${t.type === 'advance' ? 'advance' : 'salary'}`, party: warpById.get(t.personId) || '-', mode: 'Cash', moneyIn: 0, moneyOut: Number(t.amount), at: t.createdAt })
  );

  const filtered = list
    .filter((r) => modeFilter === 'all' || modeGroup(r.mode) === modeFilter)
    .filter((r) => isDateInFilter(r.date, period, fromDate, toDate))
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || String(a.at || '').localeCompare(String(b.at || '')));
  let balance = 0;
  const rows = filtered.map((r) => {
    balance = round2(balance + r.moneyIn - r.moneyOut);
    return { ...r, balance };
  });
  return {
    rows,
    totalIn: sum(rows, (r) => r.moneyIn),
    totalOut: sum(rows, (r) => r.moneyOut),
    closing: balance,
  };
};

// Party ledger: Debit = party owes us more, Credit = party owes us less (or we owe them)
export const selectPartyLedger = (state, partyId) => {
  if (!partyId) return { rows: [], totalDebit: 0, totalCredit: 0, closing: 0 };
  const list = [];
  selectMaalBills(state)
    .filter((b) => b.partyId === partyId)
    .forEach((b) => list.push({ id: b.id, date: b.date, details: `${b.source} ${b.no}`, debit: b.amount, credit: 0 }));
  (state.yarnPurchases || [])
    .filter((y) => y.partyId === partyId)
    .forEach((y) => {
      list.push({ id: y.id, date: y.date, details: `Yarn Bill ${y.billNo} (${y.quality}, ${y.kg} KG)`, debit: 0, credit: Number(y.total || 0) });
      if (Number(y.paid) > 0) list.push({ id: `${y.id}-p`, date: y.date, details: `Paid with ${y.billNo}`, debit: Number(y.paid), credit: 0 });
    });
  (state.receipts || [])
    .filter((r) => r.partyId === partyId)
    .forEach((r) =>
      list.push({
        id: r.id,
        date: r.date,
        details: `${r.direction === 'in' ? 'Money received' : 'Money paid'} ${r.no} (${r.mode})${r.orderId ? ' - order advance' : ''}`,
        debit: r.direction === 'out' ? Number(r.amount) : 0,
        credit: r.direction === 'in' ? Number(r.amount) : 0,
      })
    );
  list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  let balance = 0;
  const rows = list.map((r) => {
    balance = round2(balance + r.debit - r.credit);
    return { ...r, balance };
  });
  return { rows, totalDebit: sum(rows, (r) => r.debit), totalCredit: sum(rows, (r) => r.credit), closing: balance };
};

// Profit & Loss for a period (salary = earned salary from work entries)
export const selectProfitLoss = (state, period = 'all', fromDate, toDate) => {
  const inP = (d) => isDateInFilter(d, period, fromDate, toDate);
  const challanIncome = sum(selectChallans(state).filter((c) => inP(c.date)), (c) => c.amount);
  const warpIncome = sum(selectWarpBills(state, 'warping').filter((b) => inP(b.date)), (b) => b.amount);
  const beamIncome = sum(selectWarpBills(state, 'beam').filter((b) => inP(b.date)), (b) => b.amount);
  const yarnCost = sum((state.yarnPurchases || []).filter((y) => inP(y.date)), (y) => y.total);
  const karigarSalary = round2(
    sum((state.karigarEntries || []).filter((e) => inP(e.date)), (e) => Number(e.meter || 0) * Number(e.rateSnapshot || 0)) +
      sum((state.sareeEntries || []).filter((e) => inP(e.date)), (e) => Number(e.pieces || 0) * Number(e.pieceRateSnapshot || 0))
  );
  const warpingSalary = sum((state.beamEntries || []).filter((b) => inP(b.date)), (b) => b.rateSnapshot);
  const exp = (state.expenses || []).filter((e) => inP(e.date));
  const brokerCommission = sum(exp.filter((e) => e.category === 'Broker Commission'), (e) => e.amount);
  const otherExpenses = sum(exp.filter((e) => e.category !== 'Broker Commission'), (e) => e.amount);
  const income = [
    { id: 'i1', label: 'Challan amounts (cloth and saree sold)', amount: challanIncome },
    { id: 'i2', label: 'Warping Bills', amount: warpIncome },
    { id: 'i3', label: 'Beam Bills', amount: beamIncome },
  ];
  const cost = [
    { id: 'c1', label: 'Yarn Bought', amount: yarnCost },
    { id: 'c2', label: 'Karigar salary (earned)', amount: karigarSalary },
    { id: 'c3', label: 'Warping salary (earned)', amount: warpingSalary },
    { id: 'c4', label: 'Broker Commission paid', amount: brokerCommission },
    { id: 'c5', label: 'Other expenses', amount: otherExpenses },
  ];
  const totalIncome = sum(income, (r) => r.amount);
  const totalCost = sum(cost, (r) => r.amount);
  return { income, cost, totalIncome, totalCost, result: round2(totalIncome - totalCost) };
};

// Total salary for a year, per person (karigars and warping people)
export const selectYearlySalary = (state, year) => {
  const rows = [];
  (state.karigars || []).forEach((k) => {
    const h = selectKarigarHisab(state, k.id, String(year));
    if (h.entries.length || h.transactions.length)
      rows.push({ id: k.id, name: k.name, type: 'Karigar', work: `${h.totals.totalMeter} m, ${h.totals.totalPieces} pcs`, earning: h.totals.totalEarning, advance: h.totals.advanceGiven, paid: h.totals.paid, balance: h.totals.balanceToPay });
  });
  (state.warpingPeople || []).forEach((p) => {
    const h = selectWarpingHisab(state, p.id, String(year));
    if (h.rows.length || h.transactions.length)
      rows.push({ id: p.id, name: p.name, type: warpingTypeLabel(p.type), work: `${h.totals.totalBeams} beams`, earning: h.totals.totalEarning, advance: h.totals.advanceGiven, paid: h.totals.paid, balance: h.totals.balanceToPay });
  });
  return rows;
};
