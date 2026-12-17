'use client';

import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { formatRupees, paiseToRupeeText } from '@/lib/money';
import { buildUpiLink } from '@/lib/upi';

// The minimum-transfer plan, with "Mark as paid" and UPI link / QR for each payment.
export default function SettlementPlan({ tripId, tripName, plan, names, upiIds, hasExpenses, onChanged }) {
  const [busyKey, setBusyKey] = useState('');
  const [qrKey, setQrKey] = useState('');
  const [error, setError] = useState('');

  async function markPaid(transfer) {
    const key = `${transfer.from}-${transfer.to}`;
    setBusyKey(key);
    setError('');
    const response = await fetch(`/api/trips/${tripId}/settlements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: transfer.from,
        to: transfer.to,
        amount: paiseToRupeeText(transfer.amountPaise),
      }),
    });
    if (!response.ok) setError((await response.json()).error ?? 'Could not save');
    setBusyKey('');
    onChanged();
  }

  return (
    <section className="card">
      <h2>Settle up</h2>
      {error && <div className="error">{error}</div>}

      {plan.length === 0 ? (
        <p className="muted">
          {hasExpenses ? 'Everyone is settled up. 🎉' : 'Add an expense to see who pays whom.'}
        </p>
      ) : (
        <>
          <p className="muted">
            {plan.length} payment{plan.length > 1 ? 's' : ''} settle{plan.length > 1 ? '' : 's'} the whole trip.
          </p>
          {plan.map((t) => {
            const key = `${t.from}-${t.to}`;
            const vpa = upiIds[t.to];
            const link = vpa
              ? buildUpiLink({ vpa, name: names[t.to], amountPaise: t.amountPaise, note: tripName })
              : null;

            return (
              <div className="item" key={key}>
                <div className="between">
                  <div>
                    <strong>{names[t.from]}</strong> pays <strong>{names[t.to]}</strong>{' '}
                    <span className="neg">{formatRupees(t.amountPaise)}</span>
                  </div>
                  <div className="row" style={{ marginBottom: 0 }}>
                    {link && (
                      <>
                        <a className="btn btn-small" href={link}>Pay via UPI</a>
                        <button
                          className="btn btn-secondary btn-small"
                          onClick={() => setQrKey(qrKey === key ? '' : key)}
                        >
                          {qrKey === key ? 'Hide QR' : 'QR'}
                        </button>
                      </>
                    )}
                    <button
                      className="btn btn-secondary btn-small"
                      onClick={() => markPaid(t)}
                      disabled={busyKey === key}
                    >
                      {busyKey === key ? 'Saving...' : 'Mark as paid'}
                    </button>
                  </div>
                </div>
                {link && qrKey === key && (
                  <div style={{ marginTop: 12 }}>
                    <QRCodeSVG value={link} size={180} />
                    <div className="muted">Scan with any UPI app to pay {formatRupees(t.amountPaise)} to {vpa}</div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}