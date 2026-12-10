const crypto = require('crypto');
const Medicine = require('../models/Medicine');
const Purchase = require('../models/Purchase');
const Sale = require('../models/Sale');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const withTransaction = require('../utils/withTransaction');
const { normalizeItems, calculateTotals } = require('../utils/commerce');

const listSales = asyncHandler(async (req, res) => {
  const sales = await Sale.find({ wholesalerId: req.user._id })
    .populate('retailerId', 'name businessName')
    .sort({ saleDate: -1 });
  res.json({ sales });
});

const createSale = asyncHandler(async (req, res) => {
  const requestedItems = normalizeItems(req.body.items);
  const discount = req.body.discount === undefined ? 0 : Number(req.body.discount);
  if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
    throw new AppError('Discount must be between 0 and 100 percent.', 400);
  }

  const sale = await withTransaction(async session => {
    let retailer = null;
    if (req.body.retailerId) {
      retailer = await User.findOne({ _id: req.body.retailerId, role: 'retailer' }).session(session);
      if (!retailer) throw new AppError('Retailer account not found.', 404);
    }

    const now = new Date();
    const medicines = await Medicine.find({
      _id: { $in: requestedItems.map(item => item.medicineId) },
      wholesalerId: req.user._id,
      isActive: true
    }).session(session);
    if (medicines.length !== requestedItems.length) {
      throw new AppError('One or more medicines were not found in your inventory.', 404);
    }

    const purchaseCosts = await Purchase.aggregate([
      { $match: { wholesalerId: req.user._id, 'items.medicineId': { $in: medicines.map(medicine => medicine._id) } } },
      { $unwind: '$items' },
      { $match: { 'items.medicineId': { $in: medicines.map(medicine => medicine._id) } } },
      {
        $group: {
          _id: '$items.medicineId',
          qty: { $sum: '$items.qty' },
          totalCost: { $sum: { $multiply: ['$items.qty', '$items.unitCost'] } }
        }
      }
    ]).session(session);
    const unitCostByMedicine = new Map(
      purchaseCosts.map(row => [String(row._id), row.qty > 0 ? row.totalCost / row.qty : 0])
    );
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
        unitCost: unitCostByMedicine.has(String(medicine._id))
          ? unitCostByMedicine.get(String(medicine._id))
          : medicine.unitPrice,
        gstRate: medicine.gstRate
      };
    });

    for (const item of items) {
      const result = await Medicine.updateOne({
        _id: item.medicineId,
        wholesalerId: req.user._id,
        isActive: true,
        stockQty: { $gte: item.qty },
        expiryDate: { $gt: now }
      }, { $inc: { stockQty: -item.qty } }, { session });
      if (result.modifiedCount !== 1) {
        throw new AppError(`Stock changed or expired for ${item.name}; retry the sale.`, 409);
      }
    }

    const totals = calculateTotals(items, discount);
    const invoiceNo = String(req.body.invoiceNo || `SAL-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`).trim();
    const [created] = await Sale.create([{
      wholesalerId: req.user._id,
      retailerId: retailer ? retailer._id : null,
      customerName: String(req.body.customerName || (retailer && retailer.businessName) || 'Walk-in Retailer').trim(),
      invoiceNo,
      items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      taxAmount: totals.taxAmount,
      grandTotal: totals.totalAmount,
      saleDate: req.body.saleDate ? new Date(req.body.saleDate) : new Date()
    }], { session });
    return created;
  });

  res.status(201).json({ sale });
});

module.exports = { listSales, createSale };
