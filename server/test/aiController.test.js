const test = require('node:test');
const assert = require('node:assert/strict');
const { fallbackResponse } = require('../controllers/aiController');

const context = {
  topSellingMedicines: [],
  lowStock: [{ name: 'Medicine A', batchNumber: 'A101', stockQty: 2, minStockLevel: 10 }],
  expiringSoon: [],
  nextMonthExpiring: [{ name: 'Medicine B', batchNumber: 'B202', stockQty: 8, expiryDate: new Date('2027-01-15T00:00:00Z') }],
  expired: [],
  recentSales: [],
  recentOrders: [],
  topProfitMedicines: [{ medicineName: 'Medicine C', units: 12, grossProfit: 840 }],
  topMarginMedicines: [],
  lowMarginMedicines: [],
  currentMonthSales: { invoiceCount: 3, netSales: 2000, costOfGoodsSold: 1200, grossProfit: 800 },
  salesSummary: { totalRevenue: 9000, saleCount: 12 }
};

test('assistant fallback answers current-month sales from current-month totals in INR', () => {
  const response = fallbackResponse('wholesaler', context, "Show this month's sales");
  assert.match(response, /3 invoices/);
  assert.match(response, /₹2000\.00 net sales/);
  assert.match(response, /gross profit ₹800\.00/);
  assert.doesNotMatch(response, /₹9000/);
});

test('assistant fallback reports recorded profit, restocking batches, and next-month expiries', () => {
  assert.match(fallbackResponse('wholesaler', context, 'Which medicine gives the highest profit?'), /Medicine C: ₹840\.00 gross profit/);
  assert.match(fallbackResponse('wholesaler', context, 'Which medicines need restocking?'), /Medicine A \(A101\): 2 units/);
  const expiryResponse = fallbackResponse('wholesaler', context, 'Which batches expire next month?');
  assert.match(expiryResponse, /Medicine B \(B202\)/);
  assert.doesNotMatch(expiryResponse, /within 30 days/);
});
