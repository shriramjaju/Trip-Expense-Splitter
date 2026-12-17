// All money inside the app is an integer number of PAISE (₹1 = 100 paise).
// Floats like 0.1 + 0.2 = 0.30000000000000004 would create or lose ₹0.01,
// so we never do arithmetic on rupee decimals.

// "1,110.5" -> 111050. Returns null if the text is not a valid amount.
// We read the TEXT, because 1.15 * 100 === 114.99999999999999 in JavaScript.
export function parseRupees(input) {
  const text = String(input ?? '').trim().replace(/,/g, '');
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const rupees = Number(match[1]);
  const paise = Number((match[2] ?? '').padEnd(2, '0')); // ".5" -> 50
  return rupees * 100 + paise;
}

// 111050 -> "₹1,110.50", 40000 -> "₹400"
export function formatRupees(paise) {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const whole = Math.floor(abs / 100).toLocaleString('en-IN');
  const fraction = abs % 100;
  return `${sign}₹${whole}${fraction ? '.' + String(fraction).padStart(2, '0') : ''}`;
}

// Integer division rounded half-up (used for GST later).
export function roundDiv(a, b) {
  return Math.floor((2 * a + b) / (2 * b));
}
// 8800 -> "88.00"  (used when sending an amount to the API)
export function paiseToRupeeText(paise) {
  return `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, '0')}`;
}