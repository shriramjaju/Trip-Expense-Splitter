import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRupees, formatRupees, roundDiv } from '../lib/money.js';
import {
  splitEqually,
  itemTotal,
  computeExpense,
  computeSummary,
  minimumTransfers,
} from '../lib/splitter.js';
import { buildUpiLink } from '../lib/upi.js';

const A = 'aarav';
const B = 'bhavya';
const C = 'charan';
const D = 'diya';
const ALL = [A, B, C, D];
const members = [
  { id: A, name: 'Aarav' },
  { id: B, name: 'Bhavya' },
  { id: C, name: 'Charan' },
  { id: D, name: 'Diya' },
];

// ---------------------------------------------------------------- money ----
test('parseRupees reads text without float errors', () => {
  assert.equal(parseRupees('400'), 40000);
  assert.equal(parseRupees('1,110.5'), 111050);
  assert.equal(parseRupees('1.15'), 115); // 1.15 * 100 would be 114.99999999999999
  assert.equal(parseRupees('0.07'), 7);
  assert.equal(parseRupees('12.345'), null);
  assert.equal(parseRupees('-5'), null);
  assert.equal(parseRupees('abc'), null);
  assert.equal(parseRupees(''), null);
});

test('formatRupees uses Indian grouping', () => {
  assert.equal(formatRupees(40000), '₹400');
  assert.equal(formatRupees(111050), '₹1,110.50');
  assert.equal(formatRupees(-87400), '-₹874');
  assert.equal(formatRupees(123456700), '₹12,34,567');
});

test('roundDiv rounds half up', () => {
  assert.equal(roundDiv(166500, 10000), 17); // 16.65 -> 17
  assert.equal(roundDiv(166499, 10000), 17); // 16.6499 -> 17
  assert.equal(roundDiv(165000, 10000), 17); // 16.5 -> 17
  assert.equal(roundDiv(164999, 10000), 16);
});

// -------------------------------------------------------------- splitting ----
test('₹100 among 3 people loses and creates no paisa', () => {
  const shares = splitEqually(10000, ['x', 'y', 'z']);
  assert.deepEqual(shares, { x: 3334, y: 3333, z: 3333 });
  assert.equal(Object.values(shares).reduce((a, b) => a + b, 0), 10000);
});

test('1 paisa among 3 people', () => {
  assert.deepEqual(splitEqually(1, ['x', 'y', 'z']), { x: 1, y: 0, z: 0 });
});

test('GST rounds to the nearest paisa', () => {
  assert.deepEqual(itemTotal({ pricePaise: 333, gstBps: 500 }), { taxPaise: 17, totalPaise: 350 });
  assert.deepEqual(itemTotal({ pricePaise: 60000, gstBps: 500 }), { taxPaise: 3000, totalPaise: 63000 });
  assert.deepEqual(itemTotal({ pricePaise: 800, gstBps: 250 }), { taxPaise: 20, totalPaise: 820 }); // 2.5% GST
});

test('itemized shares always add up to the bill, even with odd splits', () => {
  const { totalPaise, shares } = computeExpense(
    {
      splitType: 'itemized',
      items: [
        { pricePaise: 33333, gstBps: 1800, sharedBy: [A, B, C] },
        { pricePaise: 999, gstBps: 500, sharedBy: [B, D] },
        { pricePaise: 1, gstBps: 0, sharedBy: [A, B, C, D] },
      ],
    },
    ALL
  );
  assert.equal(Object.values(shares).reduce((a, b) => a + b, 0), totalPaise);
});

// ----------------------------------------------- the PDF's worked example ----
const stop1 = { paidBy: A, splitType: 'equal', totalPaise: 40000 };
const stop2 = { paidBy: B, splitType: 'subset', totalPaise: 90000, participantIds: [B, C, D] };
const stop3 = {
  paidBy: C,
  splitType: 'itemized',
  items: [
    { name: 'Thukpa', pricePaise: 60000, gstBps: 500, sharedBy: [A, B, C] },
    { name: 'Special Platter', pricePaise: 40000, gstBps: 1800, sharedBy: [D] },
    { name: 'Bottled Water', pricePaise: 800, gstBps: 0, sharedBy: ALL },
  ],
};
const worked = [stop1, stop2, stop3].map((input) => ({
  paidBy: input.paidBy,
  ...computeExpense(input, ALL),
}));

test('worked example: individual shares match the PDF', () => {
  assert.deepEqual(worked[0].shares, { [A]: 10000, [B]: 10000, [C]: 10000, [D]: 10000 });
  assert.deepEqual(worked[1].shares, { [B]: 30000, [C]: 30000, [D]: 30000 });
  assert.equal(worked[2].totalPaise, 111000);
  assert.deepEqual(worked[2].shares, { [A]: 21200, [B]: 21200, [C]: 21200, [D]: 47400 });
});

test('worked example: totals, balances and 3-payment settlement match the PDF', () => {
  const summary = computeSummary(members, worked);
  assert.equal(summary.totalPaise, 241000);
  const net = Object.fromEntries(summary.rows.map((r) => [r.id, r.netPaise]));
  assert.deepEqual(net, { [A]: 8800, [B]: 28800, [C]: 49800, [D]: -87400 });
  const plan = [...summary.plan].sort((x, y) => x.amountPaise - y.amountPaise);
  assert.deepEqual(plan, [
    { from: D, to: A, amountPaise: 8800 },
    { from: D, to: B, amountPaise: 28800 },
    { from: D, to: C, amountPaise: 49800 },
  ]);
});

test('recorded repayments reduce what is still owed', () => {
  const settlements = [{ fromMember: D, toMember: A, amountPaise: 8800 }];
  const summary = computeSummary(members, worked, settlements);
  const balance = Object.fromEntries(summary.rows.map((r) => [r.id, r.balancePaise]));
  assert.deepEqual(balance, { [A]: 0, [B]: 28800, [C]: 49800, [D]: -78600 });
  assert.equal(summary.plan.length, 2);
});

test('partial repayment leaves the remainder', () => {
  const settlements = [{ fromMember: D, toMember: C, amountPaise: 30000 }];
  const summary = computeSummary(members, worked, settlements);
  const toC = summary.plan.find((t) => t.to === C);
  assert.equal(toC.amountPaise, 19800);
});

test('fully settled trip has an empty plan', () => {
  const settlements = [
    { fromMember: D, toMember: A, amountPaise: 8800 },
    { fromMember: D, toMember: B, amountPaise: 28800 },
    { fromMember: D, toMember: C, amountPaise: 49800 },
  ];
  assert.deepEqual(computeSummary(members, worked, settlements).plan, []);
});

// ------------------------------------------------------ minimum transfers ----
test('chain A owes B, B owes C becomes a single A -> C payment', () => {
  // A owes 200 (balance -200), B is even, C is owed 200.
  assert.deepEqual(minimumTransfers({ a: -20000, b: 0, c: 20000 }), [
    { from: 'a', to: 'c', amountPaise: 20000 },
  ]);
});

test('independent groups are settled separately (beats pure greedy)', () => {
  // {+6, -6} and {+4, +4, -8} are two independent groups -> 1 + 2 = 3 payments.
  // Plain greedy would need 4.
  const balances = { a: 6, b: 4, c: 4, d: -6, e: -8 };
  assert.equal(minimumTransfers(balances).length, 3);
});

test('empty and all-zero balances need no payments', () => {
  assert.deepEqual(minimumTransfers({}), []);
  assert.deepEqual(minimumTransfers({ a: 0, b: 0 }), []);
});

test('unbalanced input is rejected', () => {
  assert.throws(() => minimumTransfers({ a: 100, b: -50 }));
});

// Independent brute-force oracle: try every way of clearing one person at a time.
function bruteForceMinimum(amounts) {
  const debts = amounts.filter((x) => x !== 0);
  function dfs(start) {
    while (start < debts.length && debts[start] === 0) start++;
    if (start === debts.length) return 0;
    let best = Infinity;
    for (let i = start + 1; i < debts.length; i++) {
      if (debts[i] * debts[start] < 0) {
        debts[i] += debts[start];
        best = Math.min(best, 1 + dfs(start + 1));
        debts[i] -= debts[start];
      }
    }
    return best;
  }
  return dfs(0);
}

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('minimumTransfers settles everyone exactly and matches a brute-force oracle', () => {
  const random = mulberry32(42);
  for (let round = 0; round < 400; round++) {
    const n = 2 + Math.floor(random() * 7); // 2..8 people
    const amounts = Array.from({ length: n - 1 }, () => Math.floor(random() * 11) - 5);
    amounts.push(-amounts.reduce((a, b) => a + b, 0));
    const balances = Object.fromEntries(amounts.map((x, i) => [`p${i}`, x]));

    const transfers = minimumTransfers(balances);

    const after = { ...balances };
    for (const t of transfers) {
      assert.ok(t.amountPaise > 0 && t.from !== t.to);
      assert.ok(balances[t.from] < 0 && balances[t.to] > 0, 'debtor pays creditor');
      after[t.from] += t.amountPaise;
      after[t.to] -= t.amountPaise;
    }
    assert.ok(Object.values(after).every((x) => x === 0), 'everyone ends at zero');
    assert.equal(transfers.length, bruteForceMinimum(amounts), `round ${round}: ${amounts}`);
  }
});

test('falls back to greedy beyond 14 people and still settles everyone', () => {
  const balances = {};
  let sum = 0;
  for (let i = 0; i < 19; i++) {
    balances[`p${String(i).padStart(2, '0')}`] = (i % 2 ? -1 : 1) * (i + 1) * 37;
    sum += balances[`p${String(i).padStart(2, '0')}`];
  }
  balances.p19 = -sum;
  const after = { ...balances };
  for (const t of minimumTransfers(balances)) {
    after[t.from] += t.amountPaise;
    after[t.to] -= t.amountPaise;
  }
  assert.ok(Object.values(after).every((x) => x === 0));
});

// -------------------------------------------------------------------- UPI ----
test('UPI link carries payee, exact amount and currency', () => {
  const link = buildUpiLink({ vpa: 'aarav@okhdfc', name: 'Aarav K', amountPaise: 8850, note: 'Arunachal Trip' });
  assert.equal(link, 'upi://pay?pa=aarav@okhdfc&pn=Aarav%20K&am=88.50&cu=INR&tn=Arunachal%20Trip');
});
