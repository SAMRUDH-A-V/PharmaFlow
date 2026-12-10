const mongoose = require('mongoose');

const purchaseItemSchema = new mongoose.Schema(
  {
    medicineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
    batchNumber: { type: String, required: true, trim: true },
    qty: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Purchase quantity must be an integer.' }
    },
    unitCost: { type: Number, required: true, min: 0 },
    expiryDate: { type: Date, required: true }
  },
  { _id: false }
);

const purchaseSchema = new mongoose.Schema(
  {
    wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    invoiceNo: { type: String, required: true, trim: true },
    items: { type: [purchaseItemSchema], required: true, validate: v => v.length > 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    purchaseDate: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

purchaseSchema.index({ wholesalerId: 1, invoiceNo: 1 }, { unique: true });

module.exports = mongoose.model('Purchase', purchaseSchema);
