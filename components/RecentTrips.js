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
    <section className="card recent-trips">
      <h2>Your trips</h2>
      <p className="muted">Trips you opened on this device.</p>
      <div className="trip-list">
        {trips.map((t) => (
          <div className="trip-row" key={t.id}>
            <Link href={`/trip/${t.id}`} className="trip-link">
              {t.name}
            </Link>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => hide(t.id)}>
              Hide
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}