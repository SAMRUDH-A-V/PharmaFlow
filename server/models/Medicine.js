const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema(
  {
    wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    genericName: { type: String, trim: true, maxlength: 160, default: '' },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    batchNumber: { type: String, required: true, trim: true, maxlength: 80 },
    barcode: { type: String, trim: true, maxlength: 120, default: '' },
    manufacturer: { type: String, trim: true, maxlength: 160, default: '' },
    stockQty: {
      type: Number,
      min: 0,
      required: true,
      default: 0,
      validate: { validator: Number.isInteger, message: 'Stock quantity must be an integer.' }
    },
    unitPrice: { type: Number, min: 0, required: true },
    mrp: { type: Number, min: 0, required: true },
    gstRate: { type: Number, min: 0, max: 100, default: 0 },
    expiryDate: { type: Date, required: true },
    minStockLevel: {
      type: Number,
      min: 0,
      default: 10,
      validate: { validator: Number.isInteger, message: 'Minimum stock level must be an integer.' }
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

medicineSchema.index({ wholesalerId: 1, name: 1, batchNumber: 1 }, { unique: true });
medicineSchema.index({ wholesalerId: 1, barcode: 1 });
medicineSchema.index({ wholesalerId: 1, expiryDate: 1, stockQty: 1 });
medicineSchema.index({ wholesalerId: 1, stockQty: 1, minStockLevel: 1 });

module.exports = mongoose.model('Medicine', medicineSchema);
