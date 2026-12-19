'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { forgetTrip, readRecentTrips } from '@/lib/recentTrips';

export default function RecentTrips() {
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    setTrips(readRecentTrips());
  }, []);

  if (trips.length === 0) return null;

  function hide(id) {
    forgetTrip(id);
    setTrips(readRecentTrips());
  }

  return (
    <section className="card">
      <h2>Your trips</h2>
      <p className="muted">Trips you opened on this device.</p>
      {trips.map((t) => (
        <div className="line" key={t.id}>
          <Link href={`/trip/${t.id}`}>
            <strong>{t.name}</strong>
          </Link>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => hide(t.id)}>
            Hide
          </button>
        </div>
      ))}
    </section>
  );
}
