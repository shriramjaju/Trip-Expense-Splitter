import Avatar from '@/components/Avatar';
import { formatRupees } from '@/lib/money';

// One row per friend: who they are, what they paid and owe, and where they stand.
export default function BalanceCards({ rows }) {
  return (
    <div>
      {rows.map((r) => {
        const balance = r.balancePaise;
        const tone = balance > 0 ? 'pos' : balance < 0 ? 'neg' : '';
        const label = balance > 0 ? 'Gets back' : balance < 0 ? 'Owes' : 'Settled up';

        return (
          <div className="friend" key={r.id}>
            <Avatar name={r.name} />
            <div className="friend-main">
              <div className="friend-name">{r.name}</div>
              <div className="muted">
                Paid {formatRupees(r.paidPaise)}, share {formatRupees(r.sharePaise)}
              </div>
            </div>
            <div className="friend-amt">
              <small>{label}</small>
              {balance !== 0 && <strong className={tone}>{formatRupees(Math.abs(balance))}</strong>}
            </div>
          </div>
        );
      })}
    </div>
  );
}