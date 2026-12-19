'use client';

import { useTrip } from '@/components/TripShell';
import BalanceCards from '@/components/BalanceCards';
import CategoryIcon from '@/components/CategoryIcon';
import { categoryOf } from '@/lib/categories';
import { formatRupees } from '@/lib/money';
import { newestFirst } from '@/lib/sort';

function shortDate(raw) {
  if (!raw) return '';
  return new Date(raw).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function BalancesPage() {
  const { summary, expenses, data } = useTrip();
  const names = Object.fromEntries(data.members.map((m) => [m.id, m.name]));
  const recent = newestFirst(expenses).slice(0, 3);

  return (
    <div className="col">
      <section className="card">
        <h2>Who owes what</h2>
        <BalanceCards rows={summary.rows} />
      </section>

      <section className="card">
        <h2>Pay back</h2>
        {summary.plan.length === 0 ? (
          <p className="muted">Everyone is settled up.</p>
        ) : (
          summary.plan.map((p, i) => (
            <div className="line" key={i}>
              <span>
                {names[p.from]} pays {names[p.to]}
              </span>
              <strong>{formatRupees(p.amountPaise)}</strong>
            </div>
          ))
        )}
      </section>

      <section className="card">
        <h2>Latest expenses</h2>
        {recent.length === 0 ? (
          <p className="muted">No expenses yet. Add the first one from the Add tab.</p>
        ) : (
          recent.map((e) => {
            const cat = categoryOf(e.category);
            return (
              <div className="line" key={e.id}>
                <span className="line-main">
                  <span className="cat-ico" style={{ background: cat.color + '22', color: cat.color }}>
                    <CategoryIcon id={cat.id} size={18} />
                  </span>
                  <span>
                    {e.title}
                    <small>
                      Paid by {names[e.paidBy]}
                      {shortDate(e.createdAt) ? ` on ${shortDate(e.createdAt)}` : ''}
                    </small>
                  </span>
                </span>
                <strong>{formatRupees(e.totalPaise)}</strong>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
