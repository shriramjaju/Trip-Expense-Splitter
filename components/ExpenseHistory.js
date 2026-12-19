'use client';

import CategoryIcon from '@/components/CategoryIcon';
import { categoryOf } from '@/lib/categories';
import { formatRupees } from '@/lib/money';
import { newestFirst } from '@/lib/sort';

const LABELS = { equal: 'Equal split', subset: 'Selected friends', itemized: 'Itemized bill' };

// The complete log: who paid for what, and each person's share. Newest first.
export default function ExpenseHistory({ tripId, expenses, names, onChanged }) {
  async function remove(expense) {
    if (!window.confirm(`Delete "${expense.title}"?`)) return;
    await fetch(`/api/trips/${tripId}/expenses/${expense.id}`, { method: 'DELETE' });
    onChanged();
  }

  return (
    <section className="card">
      <h2>History</h2>
      {expenses.length === 0 && (
        <p className="muted">No expenses yet. Add the first one from the Add tab.</p>
      )}

      {newestFirst(expenses).map((e) => {
        const cat = categoryOf(e.category);
        return (
          <div className="item" key={e.id}>
            <div className="between">
              <div className="line-main">
                <span className="cat-ico" style={{ background: cat.color + '22', color: cat.color }}>
                  <CategoryIcon id={cat.id} size={18} />
                </span>
                <div>
                  <strong>{e.title}</strong>
                  <div className="muted">
                    {cat.label}, {LABELS[e.splitType]}, paid by {names[e.paidBy]} on{' '}
                    {new Date(e.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong>{formatRupees(e.totalPaise)}</strong>
                <div>
                  <button className="btn btn-danger btn-small" onClick={() => remove(e)}>
                    Delete
                  </button>
                </div>
              </div>
            </div>

            <div className="muted" style={{ marginTop: 6 }}>
              {Object.entries(e.shares)
                .filter(([, paise]) => paise > 0)
                .map(([id, paise]) => `${names[id]} ${formatRupees(paise)}`)
                .join(', ')}
            </div>

            {e.items && (
              <div className="muted" style={{ marginTop: 4 }}>
                Items: {e.items.map((i) => `${i.name} (${i.gstBps / 100}% GST)`).join(', ')}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}