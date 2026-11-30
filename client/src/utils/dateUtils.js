export const getTodayString = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const parseLocalDate = (dateStr) => {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};

export const addDays = (dateStr, days) => {
  const date = parseLocalDate(dateStr) || new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const diffDays = (fromDateStr, toDateStr) => {
  const a = parseLocalDate(fromDateStr);
  const b = parseLocalDate(toDateStr);
  if (!a || !b) return 0;
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
};

export const formatDateDisplay = (dateStr) => {
  const d = parseLocalDate(dateStr);
  if (!d) return dateStr || '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getLongDateInfo = (dateStr) => {
  const d = parseLocalDate(dateStr) || new Date();
  return {
    dayName: d.toLocaleDateString('en-IN', { weekday: 'long' }),
    formatted: d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }),
    short: d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  };
};

export const getCurrentMonth = () => getTodayString().slice(0, 7);

export const formatMonthLabel = (monthStr) => {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-').map(Number);
  if (!y || !m) return monthStr;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

export const formatTimeDisplay = (isoStr) => {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const isDateInFilter = (dateStr, periodFilter, fromDate, toDate) => {
  if (!dateStr) return false;
  const today = getTodayString();

  if (periodFilter === 'today') {
    return dateStr === today;
  }
  if (periodFilter === 'week') {
    const start = addDays(today, -6);
    return dateStr >= start && dateStr <= today;
  }
  if (periodFilter === 'month') {
    return dateStr.slice(0, 7) === today.slice(0, 7);
  }
  if (periodFilter === 'year') {
    return dateStr.slice(0, 4) === today.slice(0, 4);
  }
  if (periodFilter === 'range') {
    if (fromDate && dateStr < fromDate) return false;
    if (toDate && dateStr > toDate) return false;
    return true;
  }
  return true;
};
