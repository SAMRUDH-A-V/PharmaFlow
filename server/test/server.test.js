const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server');

test('server entry exports the Express app for serverless invocation', () => {
  assert.equal(typeof app, 'function');
  assert.equal(typeof app.listen, 'function');
});

function request(server, method, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port: server.address().port,
      method,
      path,
      headers
    }, res => {
      res.resume();
      res.on('end', () => resolve(res));
    });
    req.on('error', reject);
    req.end();
  });
}

function listen() {
  return new Promise(resolve => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });
}

test('preflight returns CORS headers before JWT or MongoDB middleware', async () => {
  const previousJwtSecret = process.env.JWT_SECRET;
  const previousMongoUri = process.env.MONGO_URI;
  delete process.env.JWT_SECRET;
  delete process.env.MONGO_URI;
  const server = await listen();

  try {
    for (const path of ['/api/orders', '/api/auth/me']) {
      const response = await request(server, 'OPTIONS', path, {
        Origin: 'https://pharma-flow-eta.vercel.app',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'authorization,content-type'
      });
      assert.equal(response.statusCode, 204);
      assert.equal(response.headers['access-control-allow-origin'], 'https://pharma-flow-eta.vercel.app');
      assert.match(response.headers['access-control-allow-methods'], /POST/);
      assert.match(response.headers['access-control-allow-headers'], /Authorization/i);
    }

    const localhostResponse = await request(server, 'OPTIONS', '/api/orders', {
      Origin: 'http://localhost:3000',
      'Access-Control-Request-Method': 'GET'
    });
    assert.equal(localhostResponse.statusCode, 204);
    assert.equal(localhostResponse.headers['access-control-allow-origin'], 'http://localhost:3000');
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
    if (previousMongoUri === undefined) delete process.env.MONGO_URI;
    else process.env.MONGO_URI = previousMongoUri;
  }
});

test('error responses retain CORS headers for the production frontend', async () => {
  const previousJwtSecret = process.env.JWT_SECRET;
  const previousMongoUri = process.env.MONGO_URI;
  delete process.env.JWT_SECRET;
  delete process.env.MONGO_URI;
  const server = await listen();

  try {
    const response = await request(server, 'GET', '/api/orders', {
      Origin: 'https://pharma-flow-eta.vercel.app'
    });
    assert.equal(response.statusCode, 500);
    assert.equal(response.headers['access-control-allow-origin'], 'https://pharma-flow-eta.vercel.app');
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
    if (previousMongoUri === undefined) delete process.env.MONGO_URI;
    else process.env.MONGO_URI = previousMongoUri;
  }
});
