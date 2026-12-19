// Validation for one itemized-bill row. The form uses it to show errors beside
// the fields; the API enforces the same rules (price via parseRupees, GST 0 to 100).
import { parseRupees } from './money.js';

export function itemErrors(item) {
  const errors = {};

  const priceText = String(item.price ?? '').trim();
  if (priceText === '') {
    errors.price = 'Enter a price';
  } else {
    const paise = parseRupees(priceText);
    if (paise === null) errors.price = 'Use a number like 250 or 250.50 (at most 2 decimal places)';
    else if (paise === 0) errors.price = 'Price must be above zero';
  }

  const gstText = String(item.gstPercent ?? '').trim();
  const gst = gstText === '' ? 0 : Number(gstText);
  if (!Number.isFinite(gst) || gst < 0 || gst > 100) {
    errors.gst = 'GST must be a number from 0 to 100';
  }

  return errors;
}

export const hasErrors = (errors) => Object.keys(errors).length > 0;
