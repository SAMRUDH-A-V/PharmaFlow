const Supplier = require('../models/Supplier');
const Medicine = require('../models/Medicine');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const supplierFields = ['name', 'contact', 'phone', 'email', 'city', 'address'];

const listSuppliers = asyncHandler(async (req, res) => {
  const [suppliers, productCounts] = await Promise.all([
    Supplier.find({ wholesalerId: req.user._id, isActive: true }).sort({ name: 1 }).lean(),
    Medicine.aggregate([
      { $match: { wholesalerId: req.user._id, isActive: true, supplierId: { $ne: null } } },
      { $group: { _id: '$supplierId', count: { $sum: 1 } } }
    ])
  ]);
  const countsBySupplier = new Map(productCounts.map(row => [String(row._id), row.count]));
  suppliers.forEach(supplier => {
    supplier.productCount = countsBySupplier.get(String(supplier._id)) || 0;
  });
  res.json({ suppliers });
});

const createSupplier = asyncHandler(async (req, res) => {
  if (!req.body.name) throw new AppError('Supplier name is required.', 400);
  const fields = Object.fromEntries(supplierFields
    .filter(field => req.body[field] !== undefined)
    .map(field => [field, req.body[field]]));
  const supplier = await Supplier.create({ ...fields, wholesalerId: req.user._id });
  res.status(201).json({ supplier });
});

const updateSupplier = asyncHandler(async (req, res) => {
  const fields = Object.fromEntries(supplierFields
    .filter(field => req.body[field] !== undefined)
    .map(field => [field, req.body[field]]));
  const supplier = await Supplier.findOneAndUpdate(
    { _id: req.params.id, wholesalerId: req.user._id, isActive: true },
    { $set: fields },
    { new: true, runValidators: true }
  );
  if (!supplier) throw new AppError('Supplier not found.', 404);
  res.json({ supplier });
});

const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findOneAndUpdate(
    { _id: req.params.id, wholesalerId: req.user._id, isActive: true },
    { $set: { isActive: false } },
    { new: true }
  );
  if (!supplier) throw new AppError('Supplier not found.', 404);
  res.json({ message: 'Supplier archived.', supplier });
});

module.exports = { listSuppliers, createSupplier, updateSupplier, deleteSupplier };
