'use client';

import { useTrip } from '@/components/TripShell';
import BalanceCards from '@/components/BalanceCards';
import { formatRupees } from '@/lib/money';

export default function BalancesPage() {
  const { summary, expenses, data } = useTrip();
  const names = Object.fromEntries(data.members.map((m) => [m.id, m.name]));
  const recent = expenses.slice(-3).reverse();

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
          recent.map((e) => (
            <div className="line" key={e.id}>
              <span>
                {e.title}
                <small>Paid by {names[e.paidBy]}</small>
              </span>
              <strong>{formatRupees(e.totalPaise)}</strong>
            </div>
          ))
        )}
      </section>
    </div>
  );
}