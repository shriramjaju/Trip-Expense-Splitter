'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PageQuote from '@/components/PageQuote';
import RecentTrips from '@/components/RecentTrips';

export default function Home() {
  const router = useRouter();
  const [tripName, setTripName] = useState('');
  const [friends, setFriends] = useState(['', '']); // start with 2 empty boxes
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const setFriend = (index, value) =>
    setFriends(friends.map((f, i) => (i === index ? value : f)));
  const addFriend = () => setFriends([...friends, '']);
  const removeFriend = (index) => setFriends(friends.filter((_, i) => i !== index));

  async function createTrip(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    const response = await fetch('/api/trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: tripName,
        members: friends.map((name) => ({ name })),
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      setError(data.error ?? 'Something went wrong');
      setBusy(false);
      return;
    }
    router.push(`/trip/${data.trip.id}`); // go to the trip page
  }

  return (
    <div className="page-bg theme-home">
      <main className="container narrow">
        <header className="trip-head">
          <h1>Trip expense splitter</h1>
          <p className="muted">
            Add the friends on your trip, log who paid for what, and see the fewest payments that settle everyone up.
          </p>
        </header>

        <form className="card" onSubmit={createTrip}>
          <h2>New trip</h2>
          {error && <div className="error">{error}</div>}

          <div className="field">
            <label htmlFor="tripName">Trip name</label>
            <input
              id="tripName"
              value={tripName}
              onChange={(e) => setTripName(e.target.value)}
              placeholder="Arunachal Pradesh trip"
            />
          </div>

          <label>Friends</label>
          {friends.map((name, index) => (
            <div className="row" key={index}>
              <input
                value={name}
                onChange={(e) => setFriend(index, e.target.value)}
                placeholder={`Friend ${index + 1}`}
                aria-label={`Friend ${index + 1} name`}
              />
              {friends.length > 2 && (
                <button
                  type="button"
                  className="btn btn-danger btn-small"
                  onClick={() => removeFriend(index)}
                >
                  Remove
                </button>
              )}
            </div>
          ))}

          <div className="row">
            <button type="button" className="btn btn-secondary" onClick={addFriend}>
              Add friend
            </button>
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Creating...' : 'Create trip'}
            </button>
          </div>
        </form>

        <RecentTrips />
        <PageQuote theme="home" />
      </main>
    </div>
  );
}