'use strict';

const test = require('node:test');
const assert = require('node:assert');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, hsn, price, qty, gstRate) {
  return { name, sku: name.toUpperCase().replace(/ /g, '-'), hsn, price, qty, gstRate };
}

function summaries(order) {
  const billed = pricing.computeTotals(order.items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);
  return {
    billed: {
      subtotal: billed.subtotal,
      discount: billed.discount,
      tax: billed.tax,
      cgst: billed.cgst,
      sgst: billed.sgst,
      total: billed.total,
      rows: billed.lines.map(function (line) {
        return { hsn: line.hsn, gstPercent: line.gstPercent, line: line.gross, lineTax: line.tax };
      })
    },
    printed: {
      subtotal: printed.subtotal,
      discount: printed.discount,
      tax: printed.tax,
      cgst: printed.cgst,
      sgst: printed.sgst,
      total: printed.total,
      rows: printed.rows.map(function (line) {
        return { hsn: line.hsn, gstPercent: line.gstPercent, line: line.line, lineTax: line.lineTax };
      })
    }
  };
}

function assertMatchesCheckout(order) {
  const result = summaries(order);
  assert.deepStrictEqual(result.printed, result.billed);
  return result;
}

test('CURRENT BEHAVIOUR: order 1001 invoice and checkout agree for 5% and 12% lines without a coupon', function () {
  const result = summaries({
    id: 1001,
    coupon: '',
    items: [item('Rice', '1006', 1000, 1), item('Ghee', '0405', 1000, 1)]
  });
  const expected = {
    subtotal: 2000,
    discount: 0,
    tax: 170,
    cgst: 85,
    sgst: 85,
    total: 2170,
    rows: [
      { hsn: '1006', gstPercent: 5, line: 1000, lineTax: 50 },
      { hsn: '0405', gstPercent: 12, line: 1000, lineTax: 120 }
    ]
  };
  assert.deepStrictEqual(result.printed, expected);
  assert.deepStrictEqual(result.billed, expected);
});

test('CURRENT BEHAVIOUR: order 1002 invoice matches checkout GST and discount for SAVE10', function () {
  const result = summaries({
    id: 1002,
    coupon: 'SAVE10',
    items: [item('Indrayani Basmati Rice', '1006', 640, 1), item('Cold-Pressed Sunflower Oil', '1512', 190, 2)]
  });
  assert.deepStrictEqual(result.printed, {
    subtotal: 1020,
    discount: 102,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9,
    rows: [
      { hsn: '1006', gstPercent: 5, line: 640, lineTax: 28.8 },
      { hsn: '1512', gstPercent: 5, line: 380, lineTax: 17.1 }
    ]
  });
  assert.deepStrictEqual(result.billed, {
    subtotal: 1020,
    discount: 102,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9,
    rows: [
      { hsn: '1006', gstPercent: 5, line: 640, lineTax: 28.8 },
      { hsn: '1512', gstPercent: 5, line: 380, lineTax: 17.1 }
    ]
  });
});

test('CURRENT BEHAVIOUR: order 1004 invoice applies the SAVE10 cap on subtotal 2240', function () {
  const result = summaries({
    id: 1004,
    coupon: 'SAVE10',
    items: [item('Cold-Pressed Groundnut Oil', '1508', 1120, 2)]
  });
  assert.deepStrictEqual(result.printed, {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [{ hsn: '1508', gstPercent: 5, line: 2240, lineTax: 104.5 }]
  });
  assert.deepStrictEqual(result.billed, {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [{ hsn: '1508', gstPercent: 5, line: 2240, lineTax: 104.5 }]
  });
});

test('CURRENT BEHAVIOUR: order 1008 invoice and checkout agree for all-18% lines without a coupon', function () {
  const result = summaries({
    id: 1008,
    coupon: '',
    items: [item('Assam CTC Masala Chai', '0902', 140, 1), item('Kokum Sherbet Concentrate', '2106', 180, 2)]
  });
  const expected = {
    subtotal: 500,
    discount: 0,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590,
    rows: [
      { hsn: '0902', gstPercent: 18, line: 140, lineTax: 25.2 },
      { hsn: '2106', gstPercent: 18, line: 360, lineTax: 64.8 }
    ]
  };
  assert.deepStrictEqual(result.printed, expected);
  assert.deepStrictEqual(result.billed, expected);
});

test('CURRENT BEHAVIOUR: order 1001 invoice matches checkout totals and GST', function () {
  assertMatchesCheckout({
    id: 1001,
    coupon: '',
    items: [item('Rice', '1006', 1000, 1, 5), item('Ghee', '0405', 1000, 1, 12)]
  });
});

test('CURRENT BEHAVIOUR: order 1002 invoice matches checkout with SAVE10 before tax', function () {
  assertMatchesCheckout({
    id: 1002,
    coupon: 'SAVE10',
    items: [item('Rice', '1006', 500, 1, 5), item('Ghee', '0405', 500, 1, 12)]
  });
});

test('CURRENT BEHAVIOUR: order 1004 invoice applies the SAVE10 cap at subtotal 2240', function () {
  assertMatchesCheckout({
    id: 1004,
    coupon: 'SAVE10',
    items: [item('Rice', '1006', 1000, 1, 5), item('Ghee', '0405', 1240, 1, 12)]
  });
});

test('CURRENT BEHAVIOUR: order 1008 invoice matches checkout for all-18% lines without a coupon', function () {
  assertMatchesCheckout({
    id: 1008,
    coupon: '',
    items: [item('Tea', '0902', 250, 1, 18), item('Coffee', '0901', 250, 1, 18)]
  });
});

test('CURRENT BEHAVIOUR: invoice resolves the HSN slab when a saved line has no gstRate', function () {
  assertMatchesCheckout({
    id: 1001,
    coupon: '',
    items: [item('Rice', '1006', 1000, 1, undefined)]
  });
});
