'use client';

import { useRouter } from 'next/navigation';
import { useTrip } from '@/components/TripShell';
import ExpenseForm from '@/components/ExpenseForm';

export default function AddExpensePage() {
  const router = useRouter();
  const { tripId, data, reload } = useTrip();

  return (
    <ExpenseForm
      tripId={tripId}
      members={data.members}
      onAdded={async () => {
        await reload();
        router.push(`/trip/${tripId}`); // after saving, show the updated balances
      }}
    />
  );
}