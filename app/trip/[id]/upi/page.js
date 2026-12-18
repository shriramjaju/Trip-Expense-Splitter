'use client';

import { useTrip } from '@/components/TripShell';
import UpiSettings from '@/components/UpiSettings';

export default function UpiPage() {
  const { tripId, data, reload } = useTrip();

  return <UpiSettings tripId={tripId} members={data.members} onChanged={reload} />;
}