const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');

test('server entry exports the Express app for serverless invocation', () => {
  assert.equal(typeof app, 'function');
  assert.equal(typeof app.listen, 'function');
});
