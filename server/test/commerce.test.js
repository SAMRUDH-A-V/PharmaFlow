const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateTotals, normalizeItems } = require('../utils/commerce');

test('normalizes duplicate medicine lines before checking quantities', () => {
  assert.deepEqual(normalizeItems([
    { medicineId: 'medicine-1', qty: 2 },
    { medicineId: 'medicine-1', qty: 3 },
    { medicineId: 'medicine-2', qty: 1 }
  ]), [
    { medicineId: 'medicine-1', qty: 5 },
    { medicineId: 'medicine-2', qty: 1 }
  ]);
});

test('rejects invalid quantities', () => {
  assert.throws(() => normalizeItems([{ medicineId: 'medicine-1', qty: 0 }]), /positive integer/);
  assert.throws(() => normalizeItems([{ medicineId: 'medicine-1', qty: 1.5 }]), /positive integer/);
});

test('calculates server-side discount and per-item GST with currency rounding', () => {
  assert.deepEqual(calculateTotals([
    { unitPrice: 25, qty: 2, gstRate: 5 },
    { unitPrice: 10, qty: 1, gstRate: 12 }
  ], 10), {
    subtotal: 60,
    discount: 10,
    taxAmount: 3.33,
    totalAmount: 57.33
  });
});
