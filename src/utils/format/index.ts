/** Indian digit grouping: 1234567 -> "12,34,567" (sign kept as a real minus). */
export const formatNumber = (n: number): string => {
  const s = String(Math.round(Math.abs(n)));
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  const body = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
  return n < 0 ? `−${body}` : body;
};

/** ₹ with Indian grouping: 30000 -> "₹30,000". */
export const formatINR = (n: number): string =>
  n < 0 ? `−₹${formatNumber(Math.abs(n))}` : `₹${formatNumber(n)}`;

/** Display mask used everywhere a mobile number is shown: 9811122201 -> "98XXX X2201". */
export const maskMobile = (mobile: string): string =>
  mobile.length >= 6 ? `${mobile.slice(0, 2)}XXX X${mobile.slice(-4)}` : mobile;

/** Aadhaar is never shown in full: "XXXX XXXX 4821". */
export const maskAadhaar = (last4: string): string => `XXXX XXXX ${last4}`;

export const initialsOf = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** Rupees to whole paise, so 0.1 + 0.2 style rounding never decides whether cash "matches". */
export const paise = (rupees: number) => Math.round(rupees * 100);

/** ₹1,234 or ₹1,234.50: what is really owed, never rounded. */
export const formatMoney = (n: number) => {
  const p = Math.abs(paise(n));
  const rupees = formatINR(Math.floor(p / 100));
  const text = p % 100 ? `${rupees}.${String(p % 100).padStart(2, '0')}` : rupees;
  return n < 0 ? `−${text}` : text;
};

/** "1234.5" typed in an amount field: digits and one dot, at most 2 decimals. */
export const cleanAmount = (text: string) => {
  const [whole, ...rest] = text.replace(/[^\d.]/g, '').split('.');
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
};
