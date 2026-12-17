'use client';
import UpiSettings from '@/components/UpiSettings';
import ExpenseForm from '@/components/ExpenseForm';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { computeSummary } from '@/lib/splitter';
import { formatRupees } from '@/lib/money';
import BalanceCards from '@/components/BalanceCards';
import SettlementPlan from '@/components/SettlementPlan';
import ExpenseHistory from '@/components/ExpenseHistory';

export default function TripPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Fetch everything about the trip from our own API.
  const load = useCallback(async () => {
    const response = await fetch(`/api/trips/${id}`, { cache: 'no-store' });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error ?? 'Could not load this trip');
      return;
    }
    setData(json);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Database rows use snake_case; our math uses camelCase. Convert, then compute.
  const view = useMemo(() => {
    if (!data) return null;
    const expenses = data.expenses.map((e) => ({
      id: e.id,
      title: e.title,
      paidBy: e.paid_by,
      splitType: e.split_type,
      totalPaise: e.total_paise,
      shares: e.shares,
      items: e.items,
      createdAt: e.created_at,
    }));
    const settlements = data.settlements.map((s) => ({
      fromMember: s.from_member,
      toMember: s.to_member,
      amountPaise: s.amount_paise,
    }));
    return {
      expenses,
      names: Object.fromEntries(data.members.map((m) => [m.id, m.name])),
      summary: computeSummary(data.members, expenses, settlements),
    };
  }, [data]);

  if (error) {
    return (
      <main className="container">
        <div className="error">{error}</div>
        <a href="/">Back to home</a>
      </main>
    );
  }
  if (!view) {
    return (
      <main className="container">
        <p className="muted">Loading trip...</p>
      </main>
    );
  }

  const { summary, expenses, names } = view;

  return (
    <main className="container">
      <a href="/" className="muted">← All trips</a>
      <h1>{data.trip.name}</h1>
      <p className="muted">Share this page's link with your friends so everyone sees the same trip.</p>

      <section className="card">
        <h2>Total trip spend</h2>
        <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{formatRupees(summary.totalPaise)}</div>
      </section>

      <section className="card">
        <h2>Balances</h2>
        <BalanceCards rows={summary.rows} />
      </section>
      <ExpenseForm tripId={id} members={data.members} onAdded={load} />
      

      <SettlementPlan
        tripId={id}
        tripName={data.trip.name}
        plan={summary.plan}
        names={names}
        upiIds={Object.fromEntries(data.members.map((m) => [m.id, m.upi_id]))}
        hasExpenses={expenses.length > 0}
        onChanged={load}
      />

      <ExpenseHistory tripId={id} expenses={expenses} names={names} onChanged={load} />

      <UpiSettings tripId={id} members={data.members} onChanged={load} />
    </main>
  );
}