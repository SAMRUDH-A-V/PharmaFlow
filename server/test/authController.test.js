const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/User');
const { register, updateMe } = require('../controllers/authController');

function invoke(handler, req) {
  return new Promise((resolve, reject) => {
    const res = {
      status() {
        return this;
      },
      json(body) {
        resolve(body);
      }
    };
    handler(req, res, reject);
  });
}

test('retailer registration requires a pharmacy/business name', async () => {
  await assert.rejects(
    invoke(register, {
      body: { name: 'Pharmacy Owner', email: 'owner@example.com', password: 'password123' }
    }),
    /pharmacy\/business name are required/
  );
});

test('retailer registration links new accounts to the demo wholesaler when present', async () => {
  const originalMethods = {
    findOne: User.findOne,
    exists: User.exists,
    create: User.create
  };
  const originalSecret = process.env.JWT_SECRET;
  const createdUsers = [];
  process.env.JWT_SECRET = 'test-jwt-secret-that-is-long-enough-for-this-case';
  User.exists = async () => null;
  User.findOne = () => ({
    select: async () => ({ _id: 'demo-wholesaler-id' })
  });
  User.create = async user => {
    createdUsers.push(user);
    return {
      _id: 'new-retailer-id',
      toJSON: () => ({ id: 'new-retailer-id', role: user.role, businessName: user.businessName })
    };
  };

  try {
    const result = await invoke(register, {
      body: {
        name: 'Pharmacy Owner',
        email: 'owner@example.com',
        password: 'password123',
        businessName: 'New Pharmacy'
      }
    });

    assert.equal(createdUsers[0].wholesalerId, 'demo-wholesaler-id');
    assert.equal(result.user.businessName, 'New Pharmacy');
    assert.ok(result.token);
  } finally {
    User.findOne = originalMethods.findOne;
    User.exists = originalMethods.exists;
    User.create = originalMethods.create;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test('profile updates persist allowed pharmacy fields without changing account role', async () => {
  const user = {
    name: 'Pharmacy Owner',
    businessName: 'Old Pharmacy',
    role: 'retailer',
    async save() {},
    toJSON() {
      return {
        name: this.name,
        businessName: this.businessName,
        role: this.role
      };
    }
  };

  const result = await invoke(updateMe, {
    user,
    body: { businessName: 'New Pharmacy', role: 'wholesaler' }
  });

  assert.equal(result.user.businessName, 'New Pharmacy');
  assert.equal(result.user.role, 'retailer');
});

test('profile updates reject an empty pharmacy/business name', async () => {
  const user = {
    async save() {},
    toJSON() {
      return {};
    }
  };

  await assert.rejects(
    invoke(updateMe, { user, body: { businessName: '  ' } }),
    /businessName cannot be empty/
  );
});
