const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    contact: { type: String, trim: true, maxlength: 120, default: '' },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    email: { type: String, lowercase: true, trim: true, maxlength: 160, default: '' },
    city: { type: String, trim: true, maxlength: 120, default: '' },
    address: { type: String, trim: true, maxlength: 500, default: '' },
    isActive: { type: Boolean, default: true }
  },ī
  { timestamps: true }
);

supplierSchema.index({ wholesalerId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Supplier', supplierSchema);
