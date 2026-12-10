const Medicine = require('../models/Medicine');
const Supplier = require('../models/Supplier');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const editableFields = [
  'name', 'genericName', 'category', 'batchNumber', 'barcode', 'manufacturer',
  'stockQty', 'unitPrice', 'mrp', 'gstRate', 'expiryDate', 'minStockLevel', 'supplierId'
];

function medicineWithExpiry(medicine) {
  const value = medicine.toObject ? medicine.toObject() : medicine;
  value.isExpired = new Date(value.expiryDate) <= new Date();
  return value;
}

async function validateSupplier(supplierId, wholesalerId) {
  if (!supplierId) return;
  const supplier = await Supplier.exists({ _id: supplierId, wholesalerId, isActive: true });
  if (!supplier) throw new AppError('Supplier not found for this wholesaler.', 400);
}

const listMedicines = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'wholesaler'
    ? { wholesalerId: req.user._id, isActive: true }
    : { isActive: true };

  if (req.query.search) {
    const search = String(req.query.search).trim().slice(0, 100);
    const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { name: expression },
      { genericName: expression },
      { category: expression },
      { batchNumber: expression },
      { barcode: expression }
    ];
  }

  const medicines = await Medicine.find(filter)
    .populate('wholesalerId', 'name businessName')
    .populate('supplierId', 'name')
    .sort({ name: 1, batchNumber: 1 });
  res.json({ medicines: medicines.map(medicineWithExpiry) });
});

const getMedicine = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, isActive: true };
  if (req.user.role === 'wholesaler') {
    filter.wholesalerId = req.user._id;
  } else {
    filter.stockQty = { $gt: 0 };
    filter.expiryDate = { $gt: new Date() };
  }
  const medicine = await Medicine.findOne(filter)
    .populate('wholesalerId', 'name businessName')
    .populate('supplierId', 'name');
  if (!medicine) throw new AppError('Medicine not found or unavailable.', 404);
  res.json({ medicine: medicineWithExpiry(medicine) });
});

const createMedicine = asyncHandler(async (req, res) => {
  await validateSupplier(req.body.supplierId, req.user._id);
  const fields = Object.fromEntries(editableFields
    .filter(field => req.body[field] !== undefined)
    .map(field => [field, req.body[field]]));
  const medicine = await Medicine.create({ ...fields, wholesalerId: req.user._id });
  res.status(201).json({ medicine: medicineWithExpiry(medicine) });
});

const updateMedicine = asyncHandler(async (req, res) => {
  await validateSupplier(req.body.supplierId, req.user._id);
  const fields = Object.fromEntries(editableFields
    .filter(field => req.body[field] !== undefined)
    .map(field => [field, req.body[field]]));
  const medicine = await Medicine.findOneAndUpdate(
    { _id: req.params.id, wholesalerId: req.user._id, isActive: true },
    { $set: fields },
    { new: true, runValidators: true }
  );
  if (!medicine) throw new AppError('Medicine not found.', 404);
  res.json({ medicine: medicineWithExpiry(medicine) });
});

const deleteMedicine = asyncHandler(async (req, res) => {
  const medicine = await Medicine.findOneAndUpdate(
    { _id: req.params.id, wholesalerId: req.user._id, isActive: true },
    { $set: { isActive: false } },
    { new: true }
  );
  if (!medicine) throw new AppError('Medicine not found.', 404);
  res.json({ message: 'Medicine archived.', medicine: medicineWithExpiry(medicine) });
});

module.exports = { listMedicines, getMedicine, createMedicine, updateMedicine, deleteMedicine };
