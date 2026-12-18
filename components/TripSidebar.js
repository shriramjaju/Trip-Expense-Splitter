'use client';

import { useState } from 'react';
import { useTrip } from '@/components/TripShell';
import Avatar from '@/components/Avatar';
import { formatRupees } from '@/lib/money';
import { categoryTotals } from '@/lib/categories';
import CategoryIcon from '@/components/CategoryIcon';

export default function TripSidebar() {
  const { summary, expenses, data } = useTrip();
  const [copied, setCopied] = useState(false);

  const members = data.members;
  const shown = members.slice(0, 5);
  const extra = members.length - shown.length;
  const settlements = data.settlements ?? [];

  const perPerson = members.length
    ? Math.round(summary.totalPaise / members.length)
    : 0;
  const topPayer = summary.rows.reduce(
    (best, r) => (r.paidPaise > (best?.paidPaise ?? 0) ? r : best),
    null
  );
  const pendingPaise = summary.plan.reduce((sum, p) => sum + p.amountPaise, 0);
  const settledPaise = settlements.reduce(
    (sum, s) => sum + (s.amountPaise ?? s.amount_paise ?? 0),
    0
  );
  const totalToPay = settledPaise + pendingPaise;
  const pct = totalToPay ? Math.round((settledPaise * 100) / totalToPay) : 0;
  const byCategory = categoryTotals(expenses);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <aside className="trip-side">
      <section className="hero-card">
        <div className="hero-label">Total trip spend</div>
        <div className="hero-amount">{formatRupees(summary.totalPaise)}</div>
        <div className="hero-foot">
          <div className="stack">
            {shown.map((m) => (
              <Avatar key={m.id} name={m.name} />
            ))}
            {extra > 0 && <span className="avatar more">+{extra}</span>}
          </div>
          <span className="hero-meta">
            {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'}
          </span>
        </div>
      </section>

      <section className="side-card">
        <h2>Trip summary</h2>

        <div className="side-row">
          <span>Average per person</span>
          <strong>{formatRupees(perPerson)}</strong>
        </div>
        <div className="side-row">
          <span>Paid the most</span>
          <strong>{topPayer ? topPayer.name : 'No one yet'}</strong>
        </div>
        <div className="side-row">
          <span>Still to settle</span>
          <strong>{formatRupees(pendingPaise)}</strong>
        </div>
        <div className="side-row">
          <span>Paid back so far</span>
          <strong>{formatRupees(settledPaise)}</strong>
        </div>

        {totalToPay > 0 && (
          <div className={pct === 100 ? 'side-progress done' : 'side-progress'}>
            <div className="side-progress-top">
              <span>Settled so far</span>
              <strong>{pct}%</strong>
            </div>
            <div className="side-bar">
              <span style={{ width: pct + '%' }} />
            </div>
          </div>
        )}

        <button type="button" className="side-copy" onClick={copyLink}>
          {copied ? 'Link copied' : 'Copy trip link'}
        </button>
      </section>

      {byCategory.length > 0 && (
        <section className="side-card">
          <h2>Spending by category</h2>
          <div className="cat-bar">
            {byCategory.map((c) => (
              <span key={c.id} title={c.label} style={{ flex: c.totalPaise, background: c.color }} />
            ))}
          </div>
          {byCategory.map((c) => (
            <div className="cat-row" key={c.id}>
              <span className="cat-ico" style={{ background: c.color + '22', color: c.color }}>
                <CategoryIcon id={c.id} size={16} />
              </span>
              <span className="cat-name">{c.label}</span>
              <span className="cat-pct">{Math.round((c.totalPaise * 100) / summary.totalPaise)}%</span>
              <strong>{formatRupees(c.totalPaise)}</strong>
            </div>
          ))}
        </section>
      )}
    </aside>
  );
}