const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    medicineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
    name: { type: String, required: true, trim: true },
    qty: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Order quantity must be an integer.' }
    },
    unitPrice: { type: Number, required: true, min: 0 },
    gstRate: { type: Number, required: true, min: 0, max: 100 }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    retailerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    orderNumber: { type: String, required: true, unique: true, trim: true },
    items: { type: [orderItemSchema], required: true, validate: v => v.length > 0 },
    subtotal: { type: Number, required: true, min: 0 },
    taxAmount: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Dispatched', 'Delivered', 'Cancelled'],
      default: 'Pending'
    },
    stockDeducted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
