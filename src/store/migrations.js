import { nextNumber } from '../utils/numbering';

// Bump this whenever the saved data shape changes, and add a step below.
export const CURRENT_VERSION = 5;

const arr = (value) => (Array.isArray(value) ? value : []);

// v1 -> v2 (Phase 1):
// - Yarn purchases become "Yarn Bills" with auto Bill No (YB-0001) and optional due date.
// - Karigar entries lose Taka Number and Yarn Used fields, gain optional machineId.
// - Karigars gain optional pieceRate (per saree piece).
// - New collections: sareeEntries, sareeQualities, machines, operators.
const migrateV1toV2 = (s) => {
  const next = { ...s };

  // Yarn bills: give every old entry a bill number in date order
  const oldYarn = arr(s.yarnPurchases);
  const ordered = [...oldYarn].sort(
    (a, b) =>
      (a.date || '').localeCompare(b.date || '') ||
      (a.createdAt || '').localeCompare(b.createdAt || '')
  );
  const assigned = new Map();
  const numbered = [];
  ordered.forEach((p) => {
    const billNo = p.billNo || nextNumber('YB', numbered);
    assigned.set(p.id, billNo);
    numbered.push({ billNo });
  });
  next.yarnPurchases = oldYarn.map((p) => ({
    ...p,
    billNo: assigned.get(p.id),
    dueDate: p.dueDate || '',
  }));

  // Karigar entries: strip removed fields
  next.karigarEntries = arr(s.karigarEntries).map((e) => {
    // eslint-disable-next-line no-unused-vars
    const { takaNumber, yarnUsedKg, yarnQuality, ...rest } = e;
    return { ...rest, machineId: e.machineId || '' };
  });

  next.karigars = arr(s.karigars).map((k) => ({ ...k, pieceRate: Number(k.pieceRate || 0) }));

  next.sareeEntries = arr(s.sareeEntries);
  next.sareeQualities = arr(s.sareeQualities);
  next.machines = arr(s.machines);
  next.operators = arr(s.operators);
  return next;
};

// v2 -> v3: "Yarn Sold" removed. Yarn bills are purchases only.
// Any sold bills already saved are moved to an archive list (not shown, not counted in stock)
// so no data is lost. The "type" field is stripped from yarn bills.
const migrateV2toV3 = (s) => {
  const yarn = arr(s.yarnPurchases);
  const sold = yarn.filter((p) => p.type === 'sold');
  const stripType = (p) => {
    // eslint-disable-next-line no-unused-vars
    const { type, ...rest } = p;
    return rest;
  };
  return {
    ...s,
    yarnPurchases: yarn.filter((p) => p.type !== 'sold').map(stripType),
    archivedYarnSales: [...arr(s.archivedYarnSales), ...sold],
  };
};

// v3 -> v4 (Phase 2): Warping and Targets
const migrateV3toV4 = (s) => ({
  ...s,
  warpingPeople: arr(s.warpingPeople),
  beamEntries: arr(s.beamEntries),
  warpingBills: arr(s.warpingBills),
  beamBills: arr(s.beamBills),
  warpingTransactions: arr(s.warpingTransactions),
  workerTargets: arr(s.workerTargets),
  operatorTargets: arr(s.operatorTargets),
  settings: { ...(s.settings || {}), warpingRatePerMeter: Number(s.settings?.warpingRatePerMeter || 0) },
});

// v4 -> v5 (Phase 3): Brokers, Challans, Money
// - Orders get itemType ('cloth' | 'saree'), designNo, brokerId. deliveredMeter is now derived from challans.
// - Old orders with deliveredMeter > 0 get an auto challan so stock stays the same.
// - Old order advances become receipts (money in) linked to the order.
const migrateV4toV5 = (s) => {
  const challans = [...arr(s.challans)];
  const receipts = [...arr(s.receipts)];
  const orders = arr(s.orders).map((o) => {
    // eslint-disable-next-line no-unused-vars
    const { deliveredMeter, ...rest } = o;
    const order = {
      ...rest,
      itemType: o.itemType === 'saree' ? 'saree' : 'cloth',
      designNo: o.designNo || '',
      brokerId: o.brokerId || '',
    };
    if (Number(deliveredMeter) > 0 && !challans.some((c) => c.orderId === o.id)) {
      challans.push({
        id: `CHL-MIG-${o.id}`,
        challanNo: nextNumber('CH', challans, 'challanNo'),
        date: o.updatedAt ? String(o.updatedAt).slice(0, 10) : o.deliveryDate || o.orderDate,
        partyId: o.partyId,
        orderId: o.id,
        brokerId: '',
        commissionPct: 0,
        items: [{ kind: 'cloth', quality: o.quality, designNo: '', qty: Number(deliveredMeter), rate: Number(o.rate || 0) }],
        transportName: '',
        vehicleNo: '',
        lrNo: '',
        issuedBy: 'Auto (old delivery)',
        status: 'Delivered',
        remarks: 'Created automatically from an old delivered order',
        createdBy: 'System',
        createdAt: new Date().toISOString(),
      });
    }
    if (Number(o.advance) > 0 && !receipts.some((r) => r.orderId === o.id)) {
      receipts.push({
        id: `RCP-MIG-${o.id}`,
        no: nextNumber('RC', receipts.filter((r) => r.direction === 'in'), 'no'),
        direction: 'in',
        date: o.orderDate,
        partyId: o.partyId,
        against: 'maal',
        amount: Number(o.advance),
        mode: 'Cash',
        reference: '',
        remarks: 'Order advance',
        orderId: o.id,
        createdBy: 'System',
        createdAt: new Date().toISOString(),
      });
    }
    return order;
  });
  return {
    ...s,
    orders,
    challans,
    receipts,
    brokers: arr(s.brokers),
    expenses: arr(s.expenses),
    settings: { ...(s.settings || {}), creditDays: Number(s.settings?.creditDays ?? 30) },
  };
};

export const migrateState = (raw) => {
  if (!raw || typeof raw !== 'object') return raw;
  let s = { ...raw };
  const version = Number(s.version || 1);

  // Make sure all base collections exist
  ['users', 'parties', 'karigars', 'yarnPurchases', 'karigarEntries', 'karigarTransactions', 'orders', 'yarnQualities', 'clothQualities'].forEach(
    (key) => {
      s[key] = arr(s[key]);
    }
  );
  s.settings = s.settings || { factoryName: 'TanaBana', supervisorBackdateDays: 2 };

  if (version < 2) s = migrateV1toV2(s);
  if (version < 3) s = migrateV2toV3(s);
  if (version < 4) s = migrateV3toV4(s);
  if (version < 5) s = migrateV4toV5(s);

  s.version = CURRENT_VERSION;
  return s;
};
