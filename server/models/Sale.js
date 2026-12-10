const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema(
  {
    medicineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
    name: { type: String, required: true, trim: true },
    qty: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Sale quantity must be an integer.' }
    },
    unitPrice: { type: Number, required: true, min: 0 },
    unitCost: { type: Number, min: 0 },
    gstRate: { type: Number, required: true, min: 0, max: 100 }
  },
  { _id: false }
);

const saleSchema = new mongoose.Schema(
  {
    wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    retailerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, trim: true, maxlength: 160, default: 'Walk-in Retailer' },
    invoiceNo: { type: String, required: true, trim: true },
    items: { type: [saleItemSchema], required: true, validate: v => v.length > 0 },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, min: 0, max: 100, default: 0 },
    taxAmount: { type: Number, required: true, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    saleDate: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

saleSchema.index({ wholesalerId: 1, invoiceNo: 1 }, { unique: true });

module.exports = mongoose.model('Sale', saleSchema);
