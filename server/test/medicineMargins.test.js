const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateMedicineMargins } = require('../utils/medicineMargins');

test('medicine margins use weighted purchase costs and fall back to saved unit cost', () => {
  const margins = calculateMedicineMargins([
    { _id: 'purchased', name: 'Purchased', batchNumber: 'P1', mrp: 30, unitPrice: 20 },
    { _id: 'fallback', name: 'Fallback', batchNumber: 'F1', mrp: 25, unitPrice: 15 }
  ], [{ _id: 'purchased', qty: 3, totalCost: 45 }]);

  assert.deepEqual(margins.map(item => [item.unitCost, item.profitPerUnit, item.marginPercent]), [
    [15, 15, 50],
    [15, 10, 40]
  ]);
});
