const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function createToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required. Set it in server/.env.');
  }
  return jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function authResponse(user, statusCode, res) {
  return res.status(statusCode).json({ token: createToken(user._id), user: user.toJSON() });
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, businessName, phone, address } = req.body;
  if (!name || !email || !password || !String(businessName || '').trim()) {
    throw new AppError('Name, email, password, and pharmacy/business name are required.', 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('Enter a valid email address.', 400);
  }
  if (String(password).length < 8) {
    throw new AppError('Password must be at least 8 characters.', 400);
  }
  if (req.body.role && req.body.role !== 'retailer') {
    throw new AppError('Public registration is limited to retailer accounts.', 403);
  }

  const existing = await User.exists({ email: String(email).toLowerCase().trim() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const demoWholesaler = await User.findOne({
    email: 'wholesaler@pharmaflow.demo',
    role: 'wholesaler'
  }).select('_id');
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'retailer',
    wholesalerId: demoWholesaler ? demoWholesaler._id : null,
    businessName,
    phone,
    address
  });
  return authResponse(user, 201, res);
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }
  return authResponse(user, 200, res);
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toJSON() });
});

const updateMe = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'businessName', 'phone', 'address'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] === undefined) continue;
    if (typeof req.body[field] !== 'string') {
      throw new AppError(`${field} must be a string.`, 400);
    }
    const value = req.body[field].trim();
    if (!value && ['name', 'businessName'].includes(field)) {
      throw new AppError(`${field} cannot be empty.`, 400);
    }
    updates[field] = value;
  }
  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one profile field to update.', 400);
  }

  Object.assign(req.user, updates);
  await req.user.save();
  res.json({ user: req.user.toJSON() });
});

module.exports = { register, login, me, updateMe };
