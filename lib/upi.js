// Builds a UPI deep link. On a phone it opens GPay / PhonePe / Paytm with
// the payee and the exact amount already filled in. The same text is the QR code.
export function buildUpiLink({ vpa, name, amountPaise, note }) {
  const amount = `${Math.floor(amountPaise / 100)}.${String(amountPaise % 100).padStart(2, '0')}`;
  const params = [
    ['pa', vpa],
    ['pn', name],
    ['am', amount],
    ['cu', 'INR'],
    ['tn', note],
  ];
  return (
    'upi://pay?' +
    params
      .filter(([, value]) => value)
      .map(([key, value]) => `${key}=${encodeURIComponent(value).replace(/%40/g, '@')}`)
      .join('&')
  );
}