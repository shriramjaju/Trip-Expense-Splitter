'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import PageQuote from '@/components/PageQuote';
import TripSidebar from '@/components/TripSidebar';
import { rememberTrip } from '@/lib/recentTrips';
import { computeSummary } from '@/lib/splitter';

const TripContext = createContext(null);

// Pages call useTrip() to get the shared trip data.
export const useTrip = () => useContext(TripContext);

// Simple line icons for the navigation.
const ICONS = {
  balances: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  add: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  settle: <path d="M4 8h13l-3-3M20 16H7l3 3" />,
  history: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  upi: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M3 10h18" />
    </>
  ),
};

function Icon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

const TABS = [
  { path: '', icon: 'balances', label: 'Balances' },
  { path: '/add', icon: 'add', label: 'Add' },
  { path: '/settle', icon: 'settle', label: 'Settle up' },
  { path: '/history', icon: 'history', label: 'History' },
  { path: '/upi', icon: 'upi', label: 'UPI' },
];

export default function TripShell({ tripId, children }) {
  const pathname = usePathname();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Fetch everything about the trip from our own API.
  const load = useCallback(async () => {
    const response = await fetch(`/api/trips/${tripId}`, { cache: 'no-store' });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error ?? 'Could not load this trip');
      return;
    }
    setData(json);
  }, [tripId]);

  useEffect(() => {
    load();
  }, [load]);

  // Remember this trip on this device so it shows up under "Your trips" on the home page.
  useEffect(() => {
    if (data) rememberTrip(tripId, data.trip.name);
  }, [data, tripId]);

  // Database rows use snake_case; our math uses camelCase. Convert, then compute.
  const view = useMemo(() => {
    if (!data) return null;
    const expenses = data.expenses.map((e) => ({
      id: e.id,
      seq: e.seq,
      title: e.title,
      paidBy: e.paid_by,
      splitType: e.split_type,
      totalPaise: e.total_paise,
      shares: e.shares,
      items: e.items,
      createdAt: e.created_at,
      category: e.category ?? 'other',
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
        <Link href="/">Back to home</Link>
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

  const base = `/trip/${tripId}`;

  // Which tab are we on? It decides the page colour and the tip at the bottom.
  const section = pathname.replace(base, '').replace('/', '');
  const theme = ['add', 'settle', 'history', 'upi'].includes(section) ? section : 'balances';

  const friendCount = data.members.length;
  const expenseCount = view.expenses.length;

  return (
    <TripContext.Provider value={{ tripId, data, ...view, reload: load }}>
      <div className={`page-bg theme-${theme}`}>
        <main className="container">
          <header className="trip-head">
            <Link href="/" className="back">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 6l-6 6 6 6" />
              </svg>
              All trips
            </Link>
            <h1>{data.trip.name}</h1>
            <p className="muted">
              {friendCount} friends, {expenseCount} {expenseCount === 1 ? 'expense' : 'expenses'}
            </p>
          </header>

          <nav className="tabs">
            {TABS.map((tab) => {
              const href = base + tab.path;
              return (
                <Link
                  key={tab.label}
                  href={href}
                  className={`tab ${pathname === href ? 'active' : ''}`}
                >
                  <Icon name={tab.icon} />
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          <div className="trip-layout">
            <TripSidebar />
            <div className="trip-main">{children}</div>
          </div>

          <PageQuote theme={theme} />

          <p className="muted sheet-note">
            Anyone with this page's link can view and edit this trip. Share it only with your group.
          </p>
        </main>
      </div>
    </TripContext.Provider>
  );
}