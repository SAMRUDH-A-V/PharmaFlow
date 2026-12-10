const test = require('node:test');
const assert = require('node:assert/strict');
const Order = require('../models/Order');
const User = require('../models/User');
const { listRetailers } = require('../controllers/retailerController');

function invoke(handler, req) {
  return new Promise((resolve, reject) => {
    handler(req, {
      json: resolve
    }, reject);
  });
}

test('retailer directory includes linked retailers without orders and preserves order totals', async () => {
  const originalAggregate = Order.aggregate;
  const originalFind = User.find;
  Order.aggregate = async () => [{
    _id: 'existing-retailer-id',
    name: 'Existing Pharmacy',
    contact: 'Existing Owner',
    orders: 2,
    totalSpend: 250,
    lastOrderAt: new Date()
  }];
  User.find = () => ({
    select() {
      return this;
    },
    lean: async () => [
      {
        _id: 'existing-retailer-id',
        name: 'Existing Owner',
        businessName: 'Existing Pharmacy',
        email: 'existing@example.com'
      },
      {
        _id: 'new-retailer-id',
        name: 'New Owner',
        businessName: 'New Pharmacy',
        email: 'new@example.com'
      }
    ]
  });

  try {
    const result = await invoke(listRetailers, { user: { _id: 'wholesaler-id' } });

    assert.equal(result.retailers.length, 2);
    assert.equal(result.retailers[0].name, 'Existing Pharmacy');
    assert.equal(result.retailers[0].orders, 2);
    assert.equal(result.retailers[1].name, 'New Pharmacy');
    assert.equal(result.retailers[1].orders, 0);
    assert.equal(result.retailers[1].totalSpend, 0);
  } finally {
    Order.aggregate = originalAggregate;
    User.find = originalFind;
  }
});
