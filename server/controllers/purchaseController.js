const Medicine = require('../models/Medicine');
const Purchase = require('../models/Purchase');
const Supplier = require('../models/Supplier');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const withTransaction = require('../utils/withTransaction');
const { roundMoney } = require('../utils/commerce');

const listPurchases = asyncHandler(async (req, res) => {
  const purchases = await Purchase.find({ wholesalerId: req.user._id })
    .populate('supplierId', 'name')
    .populate('items.medicineId', 'name batchNumber')
    .sort({ purchaseDate: -1 });
  res.json({ purchases });
});

const createPurchase = asyncHandler(async (req, res) => {
  const { supplierId, invoiceNo, items, purchaseDate } = req.body;
  if (!supplierId || !invoiceNo || !Array.isArray(items) || items.length === 0) {
    throw new AppError('Supplier, invoice number, and at least one item are required.', 400);
  }
  if (items.length > 100) {
    throw new AppError('A purchase can contain no more than 100 item lines.', 400);
  }

  const purchase = await withTransaction(async session => {
    const supplier = await Supplier.findOne({
      _id: supplierId, wholesalerId: req.user._id, isActive: true
    }).session(session);
    if (!supplier) throw new AppError('Supplier not found for this wholesaler.', 404);

    const storedItems = [];
    let totalAmount = 0;
    for (const item of items) {
      const qty = Number(item.qty);
      const unitCost = Number(item.unitCost);
      const batchNumber = String(item.batchNumber || '').trim();
      const expiryDate = new Date(item.expiryDate);
      if (!item.medicineId || !batchNumber || !Number.isInteger(qty) || qty < 1
        || !Number.isFinite(unitCost) || unitCost < 0 || !item.expiryDate
        || Number.isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
        throw new AppError('Each purchase item needs a medicine, batch, positive quantity, valid unit cost, and future expiry date.', 400);
      }

      const base = await Medicine.findOne({
        _id: item.medicineId, wholesalerId: req.user._id, isActive: true
      }).session(session);
      if (!base) throw new AppError('A selected medicine was not found.', 404);

      let batch = await Medicine.findOne({
        wholesalerId: req.user._id,
        name: base.name,
        batchNumber
      }).session(session);

      if (batch) {
        if (batch.expiryDate.getTime() !== expiryDate.getTime()) {
          throw new AppError(`Batch ${batchNumber} is already registered with a different expiry date.`, 409);
        }
        batch.stockQty += qty;
        batch.supplierId = supplier._id;
        batch.isActive = true;
        await batch.save({ session });
      } else {
        batch = new Medicine({
          wholesalerId: req.user._id,
          supplierId: supplier._id,
          name: base.name,
          genericName: base.genericName,
          category: base.category,
          batchNumber,
          barcode: base.barcode,
          manufacturer: base.manufacturer,
          stockQty: qty,
          unitPrice: base.unitPrice,
          mrp: base.mrp,
          gstRate: base.gstRate,
          expiryDate,
          minStockLevel: base.minStockLevel
        });
        await batch.save({ session });
      }

      storedItems.push({
        medicineId: batch._id,
        batchNumber,
        qty,
        unitCost,
        expiryDate
      });
      totalAmount += qty * unitCost;
    }

    const [created] = await Purchase.create([{
      wholesalerId: req.user._id,
      supplierId: supplier._id,
      invoiceNo: String(invoiceNo).trim(),
      items: storedItems,
      totalAmount: roundMoney(totalAmount),
      purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date()
    }], { session });
    return created;
  });

  res.status(201).json({ purchase });
});

module.exports = { listPurchases, createPurchase };
