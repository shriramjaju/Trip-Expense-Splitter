'use client';

import { formatRupees } from '@/lib/money';

const LABELS = { equal: '👥 Equal split', subset: '🎯 Subset split', itemized: '🍽️ Itemized bill' };

// The complete log: who paid for what, and each person's share.
export default function ExpenseHistory({ tripId, expenses, names, onChanged }) {
  async function remove(expense) {
    if (!window.confirm(`Delete "${expense.title}"?`)) return;
    await fetch(`/api/trips/${tripId}/expenses/${expense.id}`, { method: 'DELETE' });
    onChanged();
  }

  return (
    <section className="card">
      <h2>History</h2>
      {expenses.length === 0 && <p className="muted">No expenses yet.</p>}

      {expenses.map((e) => (
        <div className="item" key={e.id}>
          <div className="between">
            <div>
              <strong>{e.title}</strong>
              <div className="muted">
                {names[e.paidBy]} paid · {LABELS[e.splitType]} ·{' '}
                {new Date(e.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong>{formatRupees(e.totalPaise)}</strong>
              <div>
                <button className="btn btn-danger btn-small" onClick={() => remove(e)}>Delete</button>
              </div>
            </div>
          </div>

          <div className="muted" style={{ marginTop: 6 }}>
            {Object.entries(e.shares)
              .filter(([, paise]) => paise > 0)
              .map(([id, paise]) => `${names[id]} ${formatRupees(paise)}`)
              .join(' · ')}
          </div>

          {e.items && (
            <div className="muted" style={{ marginTop: 4 }}>
              Items: {e.items.map((i) => `${i.name} (${i.gstBps / 100}% GST)`).join(', ')}
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
