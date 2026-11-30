import { round2 } from './formatters';

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const CHALLAN_GST_TYPES = [
  { value: 'none', label: 'No GST' },
  { value: 'cgst_sgst', label: 'CGST + SGST' },
  { value: 'igst', label: 'IGST' },
];

export const CHALLAN_GST_RATES = [5, 12, 18, 28];

export const gstTypeLabel = (type) =>
  CHALLAN_GST_TYPES.find((t) => t.value === type)?.label || 'No GST';

/**
 * Compute item-wise quantities and basic amount for a list of challan items.
 */
export const calculateChallanItemsSummary = (items = []) => {
  const list = Array.isArray(items) ? items : [];
  let totalQty = 0;
  let totalMeters = 0;
  let totalPieces = 0;
  let basicAmount = 0;

  list.forEach((item) => {
    const qty = Number(item?.qty || 0);
    const rate = Number(item?.rate || 0);
    const itemAmount = round2(qty * rate);
    totalQty = round2(totalQty + qty);
    if (item?.kind === 'saree') totalPieces = round2(totalPieces + qty);
    else totalMeters = round2(totalMeters + qty);
    basicAmount = round2(basicAmount + itemAmount);
  });

  return { totalQty, totalMeters, totalPieces, basicAmount };
};

/**
 * Reusable Challan GST calculator (accurate to 2 decimal places).
 * Supports 'none', 'cgst_sgst' (split equally), and 'igst'.
 */
export const calculateChallanGst = ({ basicAmount = 0, gstType = 'none', gstRate = 0 } = {}) => {
  const cleanBasic = round2(basicAmount);
  const type = ['cgst_sgst', 'igst', 'none'].includes(gstType) ? gstType : 'none';
  const rate = type === 'none' ? 0 : Math.max(0, round2(gstRate));

  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;

  if (type === 'cgst_sgst' && rate > 0) {
    const halfRate = rate / 2;
    cgstAmount = round2((cleanBasic * halfRate) / 100);
    sgstAmount = round2((cleanBasic * halfRate) / 100);
  } else if (type === 'igst' && rate > 0) {
    igstAmount = round2((cleanBasic * rate) / 100);
  }

  const totalGst = round2(cgstAmount + sgstAmount + igstAmount);
  const grandTotal = round2(cleanBasic + totalGst);

  return {
    basicAmount: cleanBasic,
    gstType: type,
    gstRate: rate,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalGst,
    grandTotal,
  };
};

export const normalizeGst = (value) => String(value || '').trim().toUpperCase();

export const validateGst = (value) => {
  const clean = normalizeGst(value);
  if (!clean) {
    return { valid: true, clean: '', warning: '' };
  }
  if (clean.length !== 15) {
    return {
      valid: false,
      clean,
      warning: 'GST Number is usually 15 characters (like 24AABCS1429B1Z5). Please check once.',
    };
  }
  if (!GST_REGEX.test(clean)) {
    return {
      valid: false,
      clean,
      warning: 'GST Number format looks unusual (example: 24AABCS1429B1Z5). Please double check.',
    };
  }
  return { valid: true, clean, warning: '' };
};
