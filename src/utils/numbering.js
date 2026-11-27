// Auto-numbering helper: YB-0001, WB-0001, BB-0001, CH-0001, RC-0001, PM-0001
export const nextNumber = (prefix, list, field = 'billNo') => {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  let max = 0;
  (list || []).forEach((row) => {
    const match = String(row?.[field] || '').match(pattern);
    if (match) max = Math.max(max, Number(match[1]));
  });
  return `${prefix}-${String(max + 1).padStart(4, '0')}`;
};

export const sameText = (a, b) =>
  String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
