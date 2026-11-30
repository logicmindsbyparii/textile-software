// Tax Invoice helpers (used for Challan Bills made from a Delivery Challan)
import { round2 } from './formatters';

// GST state codes (first 2 digits of a GSTIN)
export const GST_STATE_CODES = {
  '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand',
  '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim',
  '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya',
  '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh',
  '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa',
  '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands',
  '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh',
};

// "24ABCDE1234F1Z5" -> { code: '24', state: 'Gujarat', pan: 'ABCDE1234F' }
export const infoFromGst = (gst) => {
  const g = String(gst || '').trim().toUpperCase();
  const code = /^\d{2}/.test(g) ? g.slice(0, 2) : '';
  return {
    code,
    state: GST_STATE_CODES[code] || '',
    pan: g.length >= 12 ? g.slice(2, 12) : '',
  };
};

// Invoice total is rounded to whole rupees; roundOff is the difference (e.g. 76290.71 -> +0.29)
export const calcRoundOff = (grandTotal) => {
  const gt = round2(grandTotal);
  return round2(Math.round(gt) - gt);
};

const ONES = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE',
  'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
const TENS = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

const twoDigits = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`);
const threeDigits = (n) => {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  return [h ? `${ONES[h]} HUNDRED` : '', rest ? twoDigits(rest) : ''].filter(Boolean).join(' ');
};

// Indian system: 76291 -> "SEVENTY SIX THOUSAND TWO HUNDRED NINETY ONE Only"
export const amountInWords = (amount) => {
  let n = Math.round(Math.abs(Number(amount) || 0));
  if (n === 0) return 'ZERO Only';
  const parts = [];
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (crore) parts.push(`${crore >= 100 ? threeDigits(crore) : twoDigits(crore)} CRORE`);
  if (lakh) parts.push(`${twoDigits(lakh)} LAKH`);
  if (thousand) parts.push(`${twoDigits(thousand)} THOUSAND`);
  if (n) parts.push(threeDigits(n));
  return `${parts.join(' ')} Only`;
};

// 72657.81 -> "72,657.81" (Indian grouping, always 2 decimals)
export const formatInvoiceMoney = (value) =>
  new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(round2(value));

// Invoice lines for a bill made from a Delivery Challan.
// Cloth: one line, Pcs = number of taka, Quantity in meters. Saree: one line per design, Pcs = Quantity.
export const invoiceRows = (bill, dc) =>
  (bill?.items || []).map((it) => {
    const qty = Number(it.qty || 0);
    const rate = Number(it.rate || 0);
    const saree = it.kind === 'saree';
    return {
      desc: saree ? [it.designNo, it.quality].filter(Boolean).join(' ') : it.quality,
      pcs: saree ? qty : Number(dc?.totalPieces || 0),
      qty,
      unit: saree ? 'Pcs' : 'Mtr',
      rate,
      amount: round2(qty * rate),
    };
  });
