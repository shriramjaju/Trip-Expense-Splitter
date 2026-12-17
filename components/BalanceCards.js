import { formatRupees } from '@/lib/money';

// One card per friend: what they paid, their actual share, and their status.
export default function BalanceCards({ rows }) {
  return (
    <div className="grid">
      {rows.map((r) => {
        const balance = r.balancePaise;
        const status =
          balance > 0 ? `Gets back ${formatRupees(balance)}`
          : balance < 0 ? `Owes ${formatRupees(-balance)}`
          : 'Settled up';
        const tone = balance > 0 ? 'pos' : balance < 0 ? 'neg' : '';

        return (
          <div className="stat" key={r.id}>
            <div className="name">{r.name}</div>
            <div className="line"><span className="muted">Paid</span><span>{formatRupees(r.paidPaise)}</span></div>
            <div className="line"><span className="muted">Share</span><span>{formatRupees(r.sharePaise)}</span></div>
            {(r.sentPaise > 0 || r.receivedPaise > 0) && (
              <div className="line">
                <span className="muted">Repaid</span>
                <span>
                  {r.sentPaise > 0 && `sent ${formatRupees(r.sentPaise)}`}
                  {r.sentPaise > 0 && r.receivedPaise > 0 && ', '}
                  {r.receivedPaise > 0 && `got ${formatRupees(r.receivedPaise)}`}
                </span>
              </div>
            )}
            <div className={`net ${tone}`}>{status}</div>
          </div>
        );
      })}
    </div>
  );
}