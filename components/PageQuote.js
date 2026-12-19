const LINES = {
  home: 'Create a trip, add your friends, and share the link so everyone sees the same numbers.',
  balances: 'Green means you get money back, red means you owe. Settle up shows the fewest payments.',
  add: 'Log expenses as they happen. A bill is easier to remember today than at the end of the trip.',
  settle: 'Pay the exact amounts shown, then tap Mark as paid so everyone’s balance stays right.',
  history: 'Every expense lists each person’s share. Delete a wrong entry and the balances fix themselves.',
  upi: 'Save each friend’s UPI ID once, and the payment link and QR code fill in the exact amount.',
};

export default function PageQuote({ theme }) {
  return (
    <p className={`page-quote q-${theme}`}>
      <span>{LINES[theme] ?? LINES.balances}</span>
    </p>
  );
}