import { computeExpense, computeSummary, minimumTransfers } from './lib/splitter.js';

const members = [
  { id: 'A', name: 'Aarav' },
  { id: 'B', name: 'Bhavya' },
  { id: 'C', name: 'Charan' },
  { id: 'D', name: 'Diya' },
];
const ALL = ['A', 'B', 'C', 'D'];

const stop1 = { paidBy: 'A', ...computeExpense({ splitType: 'equal', totalPaise: 40000 }, ALL) };

const stop2 = {
  paidBy: 'B',
  ...computeExpense({ splitType: 'subset', totalPaise: 90000, participantIds: ['B', 'C', 'D'] }, ALL),
};

const stop3 = {
  paidBy: 'C',
  ...computeExpense(
    {
      splitType: 'itemized',
      items: [
        { pricePaise: 60000, gstBps: 500, sharedBy: ['A', 'B', 'C'] },   // Thukpa
        { pricePaise: 40000, gstBps: 1800, sharedBy: ['D'] },            // Special Platter
        { pricePaise: 800, gstBps: 0, sharedBy: ['A', 'B', 'C', 'D'] },  // Bottled Water
      ],
    },
    ALL
  ),
};

console.log(stop1.shares);
console.log(stop2.shares);
console.log(stop3.totalPaise, stop3.shares);

const summary = computeSummary(members, [stop1, stop2, stop3]);
console.log('Total:', summary.totalPaise);
console.table(summary.rows);
const balances = Object.fromEntries(summary.rows.map((r) => [r.id, r.netPaise]));
console.log(minimumTransfers(balances));
const afterRepayment = computeSummary(
  members,
  [stop1, stop2, stop3],
  [{ fromMember: 'D', toMember: 'A', amountPaise: 8800 }]
);
console.log(afterRepayment.plan);