const crypto = require('crypto');
const Medicine = require('../models/Medicine');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const withTransaction = require('../utils/withTransaction');
const { normalizeItems, calculateTotals } = require('../utils/commerce');

const orderPopulate = [
  { path: 'retailerId', select: 'name email businessName phone' },
  { path: 'wholesalerId', select: 'name businessName' }
];

const listOrders = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'wholesaler'
    ? { wholesalerId: req.user._id }
    : { retailerId: req.user._id };
  const orders = await Order.find(filter).populate(orderPopulate).sort({ createdAt: -1 });
  res.json({ orders });
});

const getOrder = asyncHandler(async (req, res) => {
  const ownership = req.user.role === 'wholesaler'
    ? { wholesalerId: req.user._id }
    : { retailerId: req.user._id };
  const order = await Order.findOne({ _id: req.params.id, ...ownership }).populate(orderPopulate);
  if (!order) throw new AppError('Order not found.', 404);
  res.json({ order });
});

const createOrder = asyncHandler(async (req, res) => {
  const requestedItems = normalizeItems(req.body.items);
  const order = await withTransaction(async session => {
    const now = new Date();
    const medicines = await Medicine.find({
      _id: { $in: requestedItems.map(item => item.medicineId) },
      isActive: true
    }).session(session);
    if (medicines.length !== requestedItems.length) {
      throw new AppError('One or more medicines were not found or are unavailable.', 404);
    }

    const wholesalerId = String(medicines[0].wholesalerId);
    if (medicines.some(medicine => String(medicine.wholesalerId) !== wholesalerId)) {
      throw new AppError('A retailer order must contain medicines from one wholesaler.', 400);
    }

    const byId = new Map(medicines.map(medicine => [String(medicine._id), medicine]));
    const items = requestedItems.map(requested => {
      const medicine = byId.get(requested.medicineId);
      if (medicine.expiryDate <= now) {
        throw new AppError(`${medicine.name} (batch ${medicine.batchNumber}) is expired.`, 409);
      }
      if (medicine.stockQty < requested.qty) {
        throw new AppError(`Insufficient stock for ${medicine.name}.`, 409);
      }
      return {
        medicineId: medicine._id,
        name: medicine.name,
        qty: requested.qty,
        unitPrice: medicine.unitPrice,
        gstRate: medicine.gstRate
      };
    });
    const totals = calculateTotals(items);
    const [created] = await Order.create([{
      retailerId: req.user._id,
      wholesalerId: medicines[0].wholesalerId,
      orderNumber: `ORD-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      items,
      subtotal: totals.subtotal,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      status: 'Pending',
      stockDeducted: false
    }], { session });
    return created;
  });

  res.status(201).json({ order });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowedStatuses = ['Pending', 'Approved', 'Dispatched', 'Delivered', 'Cancelled'];
  if (!allowedStatuses.includes(status)) {
    throw new AppError(`Status must be one of: ${allowedStatuses.join(', ')}.`, 400);
  }

  const updatedOrderId = await withTransaction(async session => {
    const current = await Order.findOne({
      _id: req.params.id,
      wholesalerId: req.user._id
    }).session(session);
    if (!current) throw new AppError('Order not found.', 404);

    const transitions = {
      Pending: ['Approved', 'Cancelled'],
      Approved: ['Dispatched', 'Cancelled'],
      Dispatched: ['Delivered'],
      Delivered: [],
      Cancelled: []
    };
    if (!transitions[current.status].includes(status)) {
      throw new AppError(`Order cannot transition from ${current.status} to ${status}.`, 409);
    }

    if (status === 'Approved') {
      if (current.stockDeducted) throw new AppError('Stock has already been deducted for this order.', 409);
      const now = new Date();
      for (const item of current.items) {
        const result = await Medicine.updateOne({
          _id: item.medicineId,
          wholesalerId: req.user._id,
          isActive: true,
          stockQty: { $gte: item.qty },
          expiryDate: { $gt: now }
        }, { $inc: { stockQty: -item.qty } }, { session });
        if (result.modifiedCount !== 1) {
          throw new AppError(`Insufficient or expired stock for ${item.name}; order was not approved.`, 409);
        }
      }
      current.stockDeducted = true;
    }

    if (status === 'Cancelled' && current.stockDeducted) {
      for (const item of current.items) {
        const result = await Medicine.updateOne({
          _id: item.medicineId,
          wholesalerId: req.user._id
        }, { $inc: { stockQty: item.qty } }, { session });
        if (result.modifiedCount !== 1) {
          throw new AppError(`Could not restore stock for ${item.name}; order cancellation was rolled back.`, 409);
        }
      }
      current.stockDeducted = false;
    }

    current.status = status;
    await current.save({ session });
    return current._id;
  });

  const order = await Order.findById(updatedOrderId).populate(orderPopulate);
  res.json({ order });
});

module.exports = { listOrders, getOrder, createOrder, updateOrderStatus };
