import { roundDiv } from './money.js';
// Split `totalPaise` among the people in `memberIds` with no paisa lost.
// Example: 10000 paise (₹100) among 3 people
//   base  = floor(10000 / 3)  = 3333
//   extra = 10000 - 3333 * 3  = 1      (one leftover paisa)
//   the first `extra` people get one more paisa -> 3334, 3333, 3333
//   3334 + 3333 + 3333 = 10000, so the total is always exact.

export function splitEqually(totalPaise, memberIds) {
  const n = memberIds.length;
  if (n === 0) throw new Error('Cannot split among zero people');
  const base = Math.floor(totalPaise / n);
  const extra = totalPaise - base * n;
  const shares = {};
  memberIds.forEach((id, index) => {
    shares[id] = base + (index < extra ? 1 : 0);
  });
  return shares;
}
// GST for one restaurant item. GST is stored in basis points
// (5% = 500, 18% = 1800) so the math stays in whole numbers.
// tax = price * bps / 10000, rounded to the nearest paisa.
export function itemTotal({ pricePaise, gstBps }) {
  const taxPaise = roundDiv(pricePaise * gstBps, 10000);
  return { taxPaise, totalPaise: pricePaise + taxPaise };
}

// Works out who owes what for ONE bill. Returns { totalPaise, shares }.
//  equal    : the whole bill split among all friends on the trip
//  subset   : the whole bill split among the chosen friends only
//  itemized : each item (with its own GST) is split ONLY among the friends
//             who had it, so each person pays tax on what they actually ate
export function computeExpense(input, allMemberIds) {
  let totalPaise = 0;
  const shares = {};

  if (input.splitType === 'equal') {
    totalPaise = input.totalPaise;
    Object.assign(shares, splitEqually(totalPaise, allMemberIds));
  } else if (input.splitType === 'subset') {
    totalPaise = input.totalPaise;
    Object.assign(shares, splitEqually(totalPaise, input.participantIds));
  } else if (input.splitType === 'itemized') {
    for (const item of input.items) {
      const { totalPaise: itemPaise } = itemTotal(item);
      totalPaise += itemPaise;
      const part = splitEqually(itemPaise, item.sharedBy);
      for (const [id, amount] of Object.entries(part)) {
        shares[id] = (shares[id] ?? 0) + amount;
      }
    }
  } else {
    throw new Error('Unknown split type: ' + input.splitType);
  }

  // Safety check: the shares must add up to the bill exactly.
  const shareSum = Object.values(shares).reduce((a, b) => a + b, 0);
  if (shareSum !== totalPaise) throw new Error('Shares do not add up to the total');

  return { totalPaise, shares };
}

// Totals and per-person numbers for the whole trip.
//   paid  = what the person paid out of pocket
//   share = what they actually owe across all bills
//   net   = paid - share   (positive: gets money back, negative: owes)
// Totals, per-person numbers, and the settlement plan for the whole trip.
//   net     = paid - share                       (before any repayments)
//   balance = net + sent - received              (after repayments)
// Someone who SENT money owes less now, so their balance goes up.
// Someone who RECEIVED money is owed less now, so their balance goes down.
// The settlement plan is built from `balance`.
export function computeSummary(members, expenses, settlements = []) {
  const rows = members.map((m) => ({
    id: m.id, name: m.name,
    paidPaise: 0, sharePaise: 0, sentPaise: 0, receivedPaise: 0,
  }));
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));

  let totalPaise = 0;
  for (const expense of expenses) {
    totalPaise += expense.totalPaise;
    byId[expense.paidBy].paidPaise += expense.totalPaise;
    for (const [id, amount] of Object.entries(expense.shares)) {
      byId[id].sharePaise += amount;
    }
  }
  for (const s of settlements) {
    byId[s.fromMember].sentPaise += s.amountPaise;
    byId[s.toMember].receivedPaise += s.amountPaise;
  }

  const list = rows.map((r) => {
    const netPaise = r.paidPaise - r.sharePaise;
    return { ...r, netPaise, balancePaise: netPaise + r.sentPaise - r.receivedPaise };
  });

  const plan = minimumTransfers(Object.fromEntries(list.map((r) => [r.id, r.balancePaise])));
  return { totalPaise, rows: list, plan };
}
// Turns balances into the fewest payments.
// Input : { id: netPaise }  (positive = is owed money, negative = owes money)
// Output: [{ from, to, amountPaise }]
//
// Idea: repeatedly make the BIGGEST debtor pay the BIGGEST creditor as much
// as possible. Every payment fully clears at least one person, so with n
// people with a non-zero balance there are at most n - 1 payments.
export function minimumTransfers(balances) {
  const debtors = [];
  const creditors = [];
  let total = 0;

  for (const [id, amount] of Object.entries(balances)) {
    total += amount;
    if (amount < 0) debtors.push({ id, amount: -amount }); // store debt as positive
    else if (amount > 0) creditors.push({ id, amount });
  }
  if (total !== 0) throw new Error('Balances must add up to zero');

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers = [];
  let d = 0;
  let c = 0;
  while (d < debtors.length && c < creditors.length) {
    const pay = Math.min(debtors[d].amount, creditors[c].amount);
    transfers.push({ from: debtors[d].id, to: creditors[c].id, amountPaise: pay });
    debtors[d].amount -= pay;
    creditors[c].amount -= pay;
    if (debtors[d].amount === 0) d++;
    if (creditors[c].amount === 0) c++;
  }
  return transfers;
}