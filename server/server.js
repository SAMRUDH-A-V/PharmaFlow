const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const AppError = require('./utils/AppError');
const asyncHandler = require('./utils/asyncHandler');
const authRoutes = require('./routes/authRoutes');
const medicineRoutes = require('./routes/medicineRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const retailerRoutes = require('./routes/retailerRoutes');
const purchaseRoutes = require('./routes/purchaseRoutes');
const salesRoutes = require('./routes/salesRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reportRoutes = require('./routes/reportRoutes');
const aiRoutes = require('./routes/aiRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const localOrigins = ['http://localhost:3000', 'http://localhost:3001'];
const productionOrigins = ['https://pharma-flow-eta.vercel.app'];
const configuredOrigins = [
  process.env.CLIENT_ORIGIN,
  process.env.CLIENT_ORIGINS,
  process.env.FRONTEND_URL
].filter(Boolean).join(',');
const allowedOrigins = [...localOrigins, ...productionOrigins, ...configuredOrigins
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)];

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  optionsSuccessStatus: 204
};

app.options('*', cors(corsOptions));
app.use(cors(corsOptions));
app.use(asyncHandler(async (req, _res, next) => {
  if (req.method === 'OPTIONS') return next();
  validateJwtSecret();
  await connectDB();
  return next();
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use((req, _res, next) => {
  if (req.body === undefined) {
    req.body = {};
  } else if (req.body === null || Array.isArray(req.body) || typeof req.body !== 'object') {
    return next(new AppError('Request body must be a JSON object.', 400));
  }
  return next();
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});
app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/retailers', retailerRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/ai', aiRoutes);
app.use(notFound);
app.use(errorHandler);

function validateJwtSecret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a secret of at least 32 characters.');
  }
}

async function startServer() {
  validateJwtSecret();
  await connectDB();
  const PORT = process.env.PORT || 5000;
  const httpServer = app.listen(PORT, () => {
    console.log(`PharmaFlow API listening on port ${PORT}`);
  });

  const shutdown = async () => {
    await new Promise(resolve => httpServer.close(resolve));
    await mongoose.disconnect();
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

if (require.main === module) {
  startServer().catch(error => {
    console.error(`Server startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = app;
