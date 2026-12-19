import test from 'node:test';
import assert from 'node:assert/strict';
import { minimumTransfers } from '../lib/splitter.js';
import { parseRupees } from '../lib/money.js';
import { itemErrors } from '../lib/itemRules.js';
import { newestFirst } from '../lib/sort.js';

function settle(balances) {
  const plan = minimumTransfers(balances);
  const net = { ...balances };
  for (const p of plan) {
    net[p.from] += p.amountPaise;
    net[p.to] -= p.amountPaise;
  }
  for (const v of Object.values(net)) assert.equal(v, 0, 'everyone must end at zero');
  return plan;
}

test('settlement: Ana 8, Ben 7, Cal 5 owe; Dev 12, Esha 8 receive -> 3 payments, not 4', () => {
  const plan = settle({ ana: -800, ben: -700, cal: -500, dev: 1200, esha: 800 });
  assert.equal(plan.length, 3);
});

test('settlement: the PDF worked example still gives 3 payments', () => {
  const plan = settle({ a: 8800, b: 28800, c: 49800, d: -87400 });
  assert.equal(plan.length, 3);
});

test('money: more than two decimal places is rejected, not turned into zero', () => {
  assert.equal(parseRupees('100.999'), null);
  assert.equal(parseRupees('100.99'), 10099);
  assert.equal(parseRupees('1.15'), 115);
});

test('item rules: negative GST and bad precision give field errors', () => {
  assert.ok(itemErrors({ price: '100', gstPercent: '-5' }).gst);
  assert.ok(itemErrors({ price: '100', gstPercent: '101' }).gst);
  assert.ok(itemErrors({ price: '100', gstPercent: 'abc' }).gst);
  assert.ok(itemErrors({ price: '100.999', gstPercent: '5' }).price);
  assert.ok(itemErrors({ price: '', gstPercent: '5' }).price);
  assert.ok(itemErrors({ price: '0', gstPercent: '5' }).price);
  assert.deepEqual(itemErrors({ price: '100', gstPercent: '5' }), {});
  assert.deepEqual(itemErrors({ price: '100.50', gstPercent: '' }), {});
});

test('ordering: newest expense first, even when created at the same moment', () => {
  const same = '2026-12-19T10:00:00.000Z';
  const taxi = { id: 'x', seq: 1, createdAt: same };
  const lunch = { id: 'a', seq: 2, createdAt: same };
  assert.deepEqual(newestFirst([taxi, lunch]).map((e) => e.id), ['a', 'x']);
  assert.deepEqual(newestFirst([lunch, taxi]).map((e) => e.id), ['a', 'x']);
  // without seq, falls back to the date
  const old = { id: 'o', createdAt: '2026-12-18T10:00:00.000Z' };
  const recent = { id: 'n', createdAt: '2026-12-19T10:00:00.000Z' };
  assert.deepEqual(newestFirst([old, recent]).map((e) => e.id), ['n', 'o']);
});
