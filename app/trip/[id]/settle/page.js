'use client';

import { useTrip } from '@/components/TripShell';
import SettlementPlan from '@/components/SettlementPlan';

export default function SettlePage() {
  const { tripId, data, summary, names, expenses, reload } = useTrip();

  return (
    <SettlementPlan
      tripId={tripId}
      tripName={data.trip.name}
      plan={summary.plan}
      names={names}
      upiIds={Object.fromEntries(data.members.map((m) => [m.id, m.upi_id]))}
      hasExpenses={expenses.length > 0}
      onChanged={reload}
    />
  );
}