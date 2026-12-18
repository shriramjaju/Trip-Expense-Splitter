'use client';

import { useTrip } from '@/components/TripShell';
import ExpenseHistory from '@/components/ExpenseHistory';

export default function HistoryPage() {
  const { tripId, expenses, names, reload } = useTrip();

  return <ExpenseHistory tripId={tripId} expenses={expenses} names={names} onChanged={reload} />;
}