const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Medicine = require('../models/Medicine');
const Order = require('../models/Order');

test('medicine batch validation rejects fractional stock counts', async () => {
  const medicine = new Medicine({
    wholesalerId: new mongoose.Types.ObjectId(),
    name: 'Test Medicine',
    category: 'Analgesic',
    batchNumber: 'TEST001',
    stockQty: 1.5,
    unitPrice: 10,
    mrp: 12,
    expiryDate: new Date(Date.now() + 86400000)
  });
  const error = await medicine.validate().then(() => null, validationError => validationError);
  assert.ok(error.errors.stockQty);
});

test('orders only accept the supported fulfillment statuses', async () => {
  const order = new Order({
    retailerId: new mongoose.Types.ObjectId(),
    wholesalerId: new mongoose.Types.ObjectId(),
    orderNumber: 'TEST-ORDER',
    items: [{
      medicineId: new mongoose.Types.ObjectId(),
      name: 'Test Medicine',
      qty: 1,
      unitPrice: 10,
      gstRate: 5
    }],
    subtotal: 10,
    taxAmount: 0.5,
    totalAmount: 10.5,
    status: 'Shipped'
  });
  const error = await order.validate().then(() => null, validationError => validationError);
  assert.ok(error.errors.status);
});
