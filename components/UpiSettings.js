'use client';

import { useState } from 'react';

// Lets each friend save their UPI ID so others can pay them with one tap.
export default function UpiSettings({ tripId, members, onChanged }) {
  const [drafts, setDrafts] = useState(
    Object.fromEntries(members.map((m) => [m.id, m.upi_id ?? '']))
  );
  const [message, setMessage] = useState('');

  async function save(member) {
    setMessage('');
    const response = await fetch(`/api/trips/${tripId}/members/${member.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ upiId: drafts[member.id] }),
    });
    const json = await response.json();
    setMessage(response.ok ? `Saved ${member.name}'s UPI ID` : json.error ?? 'Could not save');
    if (response.ok) onChanged();
  }

  return (
    <section className="card">
      <h2>UPI IDs</h2>
      <p className="muted">Add a friend's UPI ID to get a "Pay via UPI" button and QR code for payments to them.</p>
      {message && <p className="muted">{message}</p>}
      {members.map((m) => (
        <div className="row" key={m.id}>
          <label style={{ width: 90, marginBottom: 0 }}>{m.name}</label>
          <input
            value={drafts[m.id]}
            onChange={(e) => setDrafts({ ...drafts, [m.id]: e.target.value })}
            placeholder="name@okhdfc"
            aria-label={`${m.name} UPI ID`}
          />
          <button type="button" className="btn btn-secondary btn-small" onClick={() => save(m)}>
            Save
          </button>
        </div>
      ))}
    </section>
  );
}