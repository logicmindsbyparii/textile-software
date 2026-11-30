export const round2 = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const formatIndianNumber = (value, forceTwoDecimals = false) => {
  const rounded = round2(value);
  const hasFraction = Math.abs(rounded % 1) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: forceTwoDecimals || hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rounded);
};

export const formatRupees = (value, forceTwoDecimals = false) => {
  const rounded = round2(value);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}₹${formatIndianNumber(Math.abs(rounded), forceTwoDecimals)}`;
};

export const formatRupeesPdf = (value, forceTwoDecimals = false) => {
  const rounded = round2(value);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}Rs. ${formatIndianNumber(Math.abs(rounded), forceTwoDecimals)}`;
};

export const formatQty = (value) => formatIndianNumber(value, false);

// ---- Daily Beam Entry: Meter ÷ Licence = Taka, full Taka × Rate = Amount ----
export const DEFAULT_BEAM_LICENCE = 110;

// Taka shown to the user (2 decimals). Example: 3000 ÷ 110 = 27.27
export const calcBeamTaka = (meter, licence) => {
  const m = Number(meter);
  const l = Number(licence);
  if (!Number.isFinite(m) || !Number.isFinite(l) || m <= 0 || l <= 0) return 0;
  return round2(m / l);
};

// Taka used for billing: only full taka count (floor). Example: 27.27 -> 27
// The tiny epsilon stops float noise (e.g. 29.9999999) from dropping a full taka.
export const calcBeamBillableTaka = (meter, licence) => {
  const m = Number(meter);
  const l = Number(licence);
  if (!Number.isFinite(m) || !Number.isFinite(l) || m <= 0 || l <= 0) return 0;
  return Math.floor(m / l + 1e-9);
};

// Amount = full Taka × Rate. Example: 27 × 20 = 540
export const calcBeamAmount = (meter, licence, rate) => round2(calcBeamBillableTaka(meter, licence) * Number(rate || 0));

// Amount for a saved beam. Old entries (saved before Licence existed) have no licence
// and their rate is per meter, so they keep their saved amount / Meter × Rate.
export const beamEntryAmount = (b) => {
  if (Number(b?.licence) > 0) return calcBeamAmount(b.meter, b.licence, b.rate);
  return round2(b?.amount ?? Number(b?.meter || 0) * Number(b?.rate || 0));
};
