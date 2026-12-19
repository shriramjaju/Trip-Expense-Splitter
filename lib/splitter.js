// ---------------------------------------------------------------------------
// The splitting engine. Pure functions, no database, no UI.
// Every amount is an integer number of PAISE (see money.js).
//
//   1. splitEqually        - divide paise among people with no paisa lost
//   2. itemTotal           - price + GST for one restaurant line item
//   3. computeExpense      - turn a bill into "who owes how much of it"
//   4. computeSummary      - totals + per-person balances + settlement plan
//   5. minimumTransfers    - fewest payments that settle everyone
// ---------------------------------------------------------------------------
import { roundDiv } from './money.js';

/**
 * Split `totalPaise` among `memberIds` so the parts ALWAYS add up to the total.
 *
 * 10000 paise (₹100) among 3 people:
 *   base  = floor(10000 / 3) = 3333
 *   extra = 10000 - 3333*3   = 1      <- one leftover paisa
 *   first `extra` people get base+1  -> 3334, 3333, 3333  (sum = 10000)
 */
export function splitEqually(totalPaise, memberIds) {
  const n = memberIds.length;
  if (n === 0) throw new Error('Cannot split among zero people');
  const base = Math.floor(totalPaise / n);
  const extra = totalPaise - base * n; // always between 0 and n-1
  const shares = {};
  memberIds.forEach((id, index) => {
    shares[id] = base + (index < extra ? 1 : 0);
  });
  return shares;
}

/**
 * One restaurant line: price plus GST, rounded to the nearest paisa.
 * `gstBps` is GST in basis points (5% = 500, 2.5% = 250) so that the tax
 * maths stays in integers: tax = price * bps / 10000.
 */
export function itemTotal({ pricePaise, gstBps }) {
  const taxPaise = roundDiv(pricePaise * gstBps, 10000);
  return { taxPaise, totalPaise: pricePaise + taxPaise };
}

/**
 * Work out who owes what for one bill.
 *
 *  equal    : whole bill split among every friend on the trip
 *  subset   : whole bill split among the chosen friends only
 *  itemized : each item (with its own GST) is split ONLY among the friends who
 *             had it, so each person pays tax on what they actually ate.
 *
 * Returns { totalPaise, shares } where shares = { memberId: paise } and
 * sum(shares) === totalPaise (checked below).
 */
export function computeExpense(input, allMemberIds) {
  let totalPaise;
  const shares = {};

  if (input.splitType === 'equal') {
    totalPaise = input.totalPaise;
    Object.assign(shares, splitEqually(totalPaise, allMemberIds));
  } else if (input.splitType === 'subset') {
    totalPaise = input.totalPaise;
    Object.assign(shares, splitEqually(totalPaise, input.participantIds));
  } else if (input.splitType === 'itemized') {
    totalPaise = 0;
    for (const item of input.items) {
      const { totalPaise: itemPaise } = itemTotal(item);
      totalPaise += itemPaise;
      const part = splitEqually(itemPaise, item.sharedBy);
      for (const [id, amount] of Object.entries(part)) {
        shares[id] = (shares[id] ?? 0) + amount;
      }
    }
  } else {
    throw new Error(`Unknown split type: ${input.splitType}`);
  }

  const shareSum = Object.values(shares).reduce((a, b) => a + b, 0);
  if (shareSum !== totalPaise) {
    // Should be impossible; if it ever happens we want a loud failure,
    // not a silently wrong balance.
    throw new Error(`Shares (${shareSum}) do not add up to total (${totalPaise})`);
  }
  return { totalPaise, shares };
}

/**
 * Totals, per-person numbers and the settlement plan for a whole trip.
 *
 *   paid    = what the person paid out of pocket across all bills
 *   share   = what they actually owe across all bills
 *   net     = paid - share        (positive: gets money back, negative: owes)
 *   balance = net, adjusted for repayments already recorded:
 *             someone who SENT money owes less; someone who RECEIVED gets less.
 *             The settlement plan is built from `balance`.
 */
export function computeSummary(members, expenses, settlements = []) {
  const rows = new Map(
    members.map((m) => [
      m.id,
      { id: m.id, name: m.name, paidPaise: 0, sharePaise: 0, sentPaise: 0, receivedPaise: 0 },
    ])
  );

  let totalPaise = 0;
  for (const expense of expenses) {
    totalPaise += expense.totalPaise;
    rows.get(expense.paidBy).paidPaise += expense.totalPaise;
    for (const [id, amount] of Object.entries(expense.shares)) {
      rows.get(id).sharePaise += amount;
    }
  }
  for (const s of settlements) {
    rows.get(s.fromMember).sentPaise += s.amountPaise;
    rows.get(s.toMember).receivedPaise += s.amountPaise;
  }

  const list = [...rows.values()].map((r) => {
    const netPaise = r.paidPaise - r.sharePaise;
    return { ...r, netPaise, balancePaise: netPaise + r.sentPaise - r.receivedPaise };
  });

  const plan = minimumTransfers(Object.fromEntries(list.map((r) => [r.id, r.balancePaise])));
  return { totalPaise, rows: list, plan };
}

// ---------------------------------------------------------------------------
// Minimum-transfer settlement
//
// Input : balances { id: paise }  (positive = is owed, negative = owes; sums to 0)
// Output: [{ from, to, amountPaise }]  - the fewest payments that zero everyone.
//
// Key idea: a group of k people whose balances add up to zero can always be
// settled with k-1 payments. So fewer payments = split everyone into as MANY
// independent zero-sum groups as possible, then settle each group on its own.
//   payments = (people with a balance) - (number of zero-sum groups)
// Finding the max number of groups is a subset-sum style problem (NP-hard in
// general), but trips are small, so for up to EXACT_LIMIT people we solve it
// exactly with a bitmask DP. Beyond that we fall back to the greedy method.
// ---------------------------------------------------------------------------
const EXACT_LIMIT = 14;

export function minimumTransfers(balances) {
  const entries = Object.entries(balances)
    .filter(([, amount]) => amount !== 0)
    .map(([id, amount]) => ({ id, amount }))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)); // deterministic

  const total = entries.reduce((sum, e) => sum + e.amount, 0);
  if (total !== 0) throw new Error(`Balances must sum to zero, got ${total}`);
  if (entries.length === 0) return [];

  if (entries.length > EXACT_LIMIT) return greedyTransfers(entries);
  return splitIntoZeroSumGroups(entries).flatMap(greedyTransfers);
}

/**
 * Greedy settlement of ONE group: repeatedly make the biggest debtor pay the
 * biggest creditor as much as possible. Each payment fully clears at least one
 * person, so it never needs more than (people - 1) payments.
 */
function greedyTransfers(entries) {
  const byAmountDesc = (a, b) => b.amount - a.amount || (a.id < b.id ? -1 : 1);
  const debtors = entries.filter((e) => e.amount < 0).map((e) => ({ id: e.id, amount: -e.amount })).sort(byAmountDesc);
  const creditors = entries.filter((e) => e.amount > 0).map((e) => ({ ...e })).sort(byAmountDesc);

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

/**
 * Split people into the maximum number of groups that each sum to zero.
 *
 * Bitmask DP: a "mask" is a subset of people (bit i set = person i is in it).
 *   sum[mask]  = total balance of that subset
 *   best[mask] = if we line the subset's people up in the best possible order,
 *                the most times the running total can hit exactly zero.
 * Every time the running total hits zero, the people since the last zero form
 * one independent group. best[full] is therefore the max number of groups.
 * We then walk back through the DP to recover that best ordering and cut it
 * into groups at each zero.
 */
function splitIntoZeroSumGroups(entries) {
  const n = entries.length;
  const full = (1 << n) - 1;

  const sum = new Float64Array(full + 1);
  for (let mask = 1; mask <= full; mask++) {
    const lowestBit = mask & -mask;
    const person = 31 - Math.clz32(lowestBit);
    sum[mask] = sum[mask ^ lowestBit] + entries[person].amount;
  }

  const best = new Int8Array(full + 1);
  for (let mask = 1; mask <= full; mask++) {
    let top = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) top = Math.max(top, best[mask ^ (1 << i)]);
    }
    best[mask] = top + (sum[mask] === 0 ? 1 : 0);
  }

  // Recover the ordering: peel off the last person repeatedly.
  const order = [];
  let mask = full;
  while (mask) {
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i) && best[mask ^ (1 << i)] + (sum[mask] === 0 ? 1 : 0) === best[mask]) {
        order.push(i);
        mask ^= 1 << i;
        break;
      }
    }
  }
  order.reverse();

  // Cut the ordering into groups wherever the running total is zero.
  const groups = [];
  let current = [];
  let running = 0;
  for (const i of order) {
    current.push(entries[i]);
    running += entries[i].amount;
    if (running === 0) {
      groups.push(current);
      current = [];
    }
  }
  return groups;
}
