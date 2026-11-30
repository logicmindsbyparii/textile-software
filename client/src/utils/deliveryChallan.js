// Delivery Challan helpers (separate from the Challan Bill module in gst.js)
import { round2 } from './formatters';

// Print layout: 5 side-by-side groups of SrNo + Meter, 12 rows each = 60 pieces per page
export const DC_GROUPS_PER_PAGE = 5;
export const DC_ROWS_PER_GROUP = 12;
export const DC_PIECES_PER_PAGE = DC_GROUPS_PER_PAGE * DC_ROWS_PER_GROUP;

// Meter entries -> numbered pieces. Blank / zero rows are skipped; SrNo is always 1..n.
export const normalizeDcPieces = (pieces) =>
  (pieces || [])
    .map((p) => round2(typeof p === 'object' && p !== null ? p.meter : p))
    .filter((m) => m > 0)
    .map((meter, i) => ({ srNo: i + 1, meter }));

export const calcDcTotals = (pieces) => {
  const list = normalizeDcPieces(pieces);
  return {
    totalPieces: list.length,
    totalMeters: round2(list.reduce((s, p) => s + p.meter, 0)),
  };
};

// Next challan number for one factory: plain numbers 1, 2, 3 ... counted per factory
export const nextDcNumber = (challans, factoryId) => {
  let max = 0;
  (challans || []).forEach((c) => {
    if (c.factoryId !== factoryId) return;
    const n = Number(String(c.challanNo || '').trim());
    if (Number.isInteger(n) && n > max) max = n;
  });
  return String(max + 1);
};

// Split pieces into printed pages, each page into 5 column groups of 12 rows (column by column)
export const buildDcPages = (pieces) => {
  const list = normalizeDcPieces(pieces);
  const pages = [];
  for (let start = 0; start < Math.max(list.length, 1); start += DC_PIECES_PER_PAGE) {
    const slice = list.slice(start, start + DC_PIECES_PER_PAGE);
    const groups = [];
    for (let g = 0; g < DC_GROUPS_PER_PAGE; g += 1) {
      const rows = slice.slice(g * DC_ROWS_PER_GROUP, (g + 1) * DC_ROWS_PER_GROUP);
      groups.push({ rows, total: round2(rows.reduce((s, p) => s + p.meter, 0)) });
    }
    pages.push({ groups });
  }
  return pages;
};

export const formatDcMeter = (value) => round2(value).toFixed(2);

// dd-mm-yyyy like the printed reference
export const formatDcDate = (dateStr) => {
  const [y, m, d] = String(dateStr || '').split('-');
  return y && m && d ? `${d}-${m}-${y}` : '';
};
