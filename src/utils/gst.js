const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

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
