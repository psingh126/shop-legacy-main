'use strict';

const test = require('node:test');
const assert = require('node:assert');
const dates = require('../lib/dates');
const orders = require('../lib/orders');
const ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '28/12/2021', status: 'completed', customer: 'Meera' },
      { id: 2, date: '30/01/2022', status: 'completed', customer: 'Meera' },
      { id: 3, date: '15/03/2022', status: 'completed', customer: 'Meera' }
    ]
  };
}

function ledgerDb() {
  return {
    nextSettlementId: 501,
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: []
  };
}

test('CURRENT BEHAVIOUR: normalizeDateKey converts date-picker ISO dates to DD/MM/YYYY', function () {
  assert.strictEqual(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.strictEqual(dates.normalizeDateKey('15/03/2022'), '15/03/2022');
});

test('CURRENT BEHAVIOUR: orders.list sorts mixed DD/MM/YYYY dates newest first by calendar date', function () {
  assert.deepStrictEqual(orders.list(orderDb()).map(function (o) { return o.id; }), [3, 2, 1]);
});

test('CURRENT BEHAVIOUR: orders.list applies ISO from/to filters by calendar date', function () {
  const db = orderDb();
  assert.deepStrictEqual(orders.list(db, { from: '2022-03-01' }).map(function (o) { return o.id; }), [3]);
  assert.deepStrictEqual(orders.list(db, { to: '2022-02-01' }).map(function (o) { return o.id; }), [2, 1]);
  assert.deepStrictEqual(orders.list(db, { from: '2022-03-01', to: '2022-03-31' }).map(function (o) { return o.id; }), [3]);
});

test('CURRENT BEHAVIOUR: numeric settlement 500 produces Meera balance 732.01', function () {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 500, 'cash', 'numeric');

  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.customer.totalSettled, 1700);
  assert.strictEqual(result.customer.balance, 732.01);
  assert.strictEqual(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement 500 is treated as a number', function () {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON string');

  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.customer.totalSettled, 1700);
  assert.strictEqual(result.customer.balance, 732.01);
  assert.strictEqual(typeof result.customer.totalSettled, 'number');
  assert.strictEqual(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlement amounts are rejected without mutation', function () {
  for (const amount of [0, -1]) {
    const db = ledgerDb();
    const result = ledger.recordSettlement(db, 1, amount, 'cash', 'invalid');
    assert.strictEqual(result.ok, false);
    assert.strictEqual(db.customers[0].totalSettled, 1200);
    assert.deepStrictEqual(db.settlements, []);
  }
});

test('CURRENT BEHAVIOUR: non-numeric settlement is rejected without mutation', function () {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 'not-a-number', 'cash', 'invalid');

  assert.strictEqual(result.ok, false);
  assert.strictEqual(db.customers[0].totalSettled, 1200);
  assert.strictEqual(db.customers[0].balance, 1232.01);
  assert.deepStrictEqual(db.settlements, []);
});

test('CURRENT BEHAVIOUR: orders.list sorts dates newest first by calendar date', function () {
  assert.deepStrictEqual(orders.list(orderDb()).map(function (o) { return o.id; }), [3, 2, 1]);
});

test('CURRENT BEHAVIOUR: ISO date-picker from/to filters select the calendar date range', function () {
  const db = orderDb();
  assert.deepStrictEqual(orders.list(db, { from: '2022-03-01' }).map(function (o) { return o.id; }), [3]);
  assert.deepStrictEqual(orders.list(db, { to: '2022-02-01' }).map(function (o) { return o.id; }), [2, 1]);
  assert.deepStrictEqual(orders.list(db, { from: '2022-03-01', to: '2022-03-31' }).map(function (o) { return o.id; }), [3]);
});

test('CURRENT BEHAVIOUR: numeric string settlement updates totals as numbers', function () {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON string');

  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.customer.totalSettled, 1700);
  assert.strictEqual(result.customer.balance, 732.01);
  assert.strictEqual(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: non-numeric settlement amount is rejected without mutation', function () {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 'not-a-number', 'cash', 'invalid');

  assert.strictEqual(result.ok, false);
  assert.strictEqual(db.customers[0].totalSettled, 1200);
  assert.strictEqual(db.customers[0].balance, 1232.01);
  assert.deepStrictEqual(db.settlements, []);
});
