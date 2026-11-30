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
