const { app, validateJwtSecret } = require('./server');
const connectDB = require('./config/db');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return app(req, res);
  validateJwtSecret();
  await connectDB();
  return app(req, res);
};
