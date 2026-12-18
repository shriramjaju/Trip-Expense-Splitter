// The categories an expense can have. The id is what gets stored in the database.
export const CATEGORIES = [
  { id: 'food', label: 'Food', color: '#f97316' },
  { id: 'travel', label: 'Travel', color: '#2f6fed' },
  { id: 'stay', label: 'Stay', color: '#8b5cf6' },
  { id: 'tickets', label: 'Tickets', color: '#14b8a6' },
  { id: 'other', label: 'Other', color: '#94a3b8' },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[4];

// Total paise per category, biggest first. Categories with no spend are left out.
export function categoryTotals(expenses) {
  const sums = {};
  for (const e of expenses) {
    const id = CATEGORY_IDS.includes(e.category) ? e.category : 'other';
    sums[id] = (sums[id] ?? 0) + e.totalPaise;
  }
  return CATEGORIES.filter((c) => sums[c.id] > 0)
    .map((c) => ({ ...c, totalPaise: sums[c.id] }))
    .sort((a, b) => b.totalPaise - a.totalPaise);
}