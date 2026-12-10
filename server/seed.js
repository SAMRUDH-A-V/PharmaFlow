require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Medicine = require('./models/Medicine');
const Supplier = require('./models/Supplier');
const Sale = require('./models/Sale');
const Order = require('./models/Order');

const DEMO_PASSWORD = 'PharmaFlowDemo!2026';

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

async function seed() {
  await connectDB();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const wholesaler = await User.findOneAndUpdate(
    { email: 'wholesaler@pharmaflow.demo' },
    {
      $set: {
        name: 'PharmaFlow Wholesaler',
        passwordHash,
        role: 'wholesaler',
        businessName: 'PharmaFlow Wholesale Hub',
        phone: '+91 98765 43210',
        address: 'Mumbai, India'
      }
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  const retailer = await User.findOneAndUpdate(
    { email: 'retailer@pharmaflow.demo' },
    {
      $set: {
        name: 'PharmaFlow Retailer',
        passwordHash,
        role: 'retailer',
        businessName: 'City Care Pharmacy',
        phone: '+91 98000 12345',
        address: 'Chennai, India'
      }
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const supplierSeed = [
    { name: 'MedPlus Pharma', contact: 'Rajan Kumar', phone: '+91 98765 43210', email: 'rajan@medplus.com', city: 'Mumbai' },
    { name: 'LifeCare Labs', contact: 'Priya Singh', phone: '+91 91234 56780', email: 'priya@lifecare.com', city: 'Delhi' },
    { name: 'Sun Pharma', contact: 'Amit Shah', phone: '+91 99887 76655', email: 'amit@sunpharma.com', city: 'Ahmedabad' },
    { name: 'Cipla Ltd', contact: 'Neha Sharma', phone: '+91 97654 32109', email: 'neha@cipla.com', city: 'Pune' }
  ];
  const suppliers = {};
  for (const data of supplierSeed) {
    suppliers[data.name] = await Supplier.findOneAndUpdate(
      { wholesalerId: wholesaler._id, name: data.name },
      { $set: { ...data, wholesalerId: wholesaler._id, isActive: true } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  const medicineSeed = [
    { name: 'Paracetamol 500mg', category: 'Analgesic', batchNumber: 'PCT001', manufacturer: 'MedPlus Pharma', stockQty: 500, unitPrice: 25, mrp: 30, gstRate: 5, expiryDays: 180, minStockLevel: 100, supplier: 'MedPlus Pharma' },
    { name: 'Amoxicillin 250mg', category: 'Antibiotic', batchNumber: 'AMX001', manufacturer: 'LifeCare Labs', stockQty: 120, unitPrice: 45, mrp: 55, gstRate: 5, expiryDays: -10, minStockLevel: 30, supplier: 'LifeCare Labs' },
    { name: 'Cetirizine 10mg', category: 'Antihistamine', batchNumber: 'CET001', manufacturer: 'Sun Pharma', stockQty: 800, unitPrice: 30, mrp: 36, gstRate: 5, expiryDays: 120, minStockLevel: 100, supplier: 'Sun Pharma' },
    { name: 'Vitamin D3', category: 'Supplement', batchNumber: 'VIT001', manufacturer: 'MedPlus Pharma', stockQty: 350, unitPrice: 60, mrp: 72, gstRate: 5, expiryDays: 240, minStockLevel: 75, supplier: 'MedPlus Pharma' },
    { name: 'Omeprazole 20mg', category: 'Gastric', batchNumber: 'OME001', manufacturer: 'Cipla Ltd', stockQty: 50, unitPrice: 40, mrp: 48, gstRate: 5, expiryDays: -4, minStockLevel: 60, supplier: 'Cipla Ltd' },
    { name: 'Metformin 500mg', category: 'Diabetic', batchNumber: 'MET001', manufacturer: 'LifeCare Labs', stockQty: 300, unitPrice: 55, mrp: 66, gstRate: 5, expiryDays: 250, minStockLevel: 75, supplier: 'LifeCare Labs' },
    { name: 'Atorvastatin 10mg', category: 'Cardiac', batchNumber: 'ATO001', manufacturer: 'Sun Pharma', stockQty: 180, unitPrice: 80, mrp: 96, gstRate: 5, expiryDays: 200, minStockLevel: 50, supplier: 'Sun Pharma' },
    { name: 'Azithromycin 500mg', category: 'Antibiotic', batchNumber: 'AZI001', manufacturer: 'Cipla Ltd', stockQty: 8, unitPrice: 120, mrp: 144, gstRate: 5, expiryDays: 60, minStockLevel: 25, supplier: 'Cipla Ltd' },
    { name: 'Ibuprofen 400mg', category: 'Analgesic', batchNumber: 'IBU001', manufacturer: 'MedPlus Pharma', stockQty: 420, unitPrice: 20, mrp: 24, gstRate: 5, expiryDays: 300, minStockLevel: 100, supplier: 'MedPlus Pharma' },
    { name: 'Montelukast 10mg', category: 'Respiratory', batchNumber: 'MON001', manufacturer: 'Sun Pharma', stockQty: 25, unitPrice: 90, mrp: 108, gstRate: 5, expiryDays: 15, minStockLevel: 50, supplier: 'Sun Pharma' }
  ];
  const medicines = {};
  for (const data of medicineSeed) {
    const { expiryDays, supplier, ...medicineData } = data;
    medicines[data.name] = await Medicine.findOneAndUpdate(
      { wholesalerId: wholesaler._id, name: data.name, batchNumber: data.batchNumber },
      {
        $set: {
          ...medicineData,
          wholesalerId: wholesaler._id,
          supplierId: suppliers[supplier]._id,
          expiryDate: daysFromNow(expiryDays),
          isActive: true
        }
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  const sampleOrderItems = [{
    medicineId: medicines['Paracetamol 500mg']._id,
    name: 'Paracetamol 500mg',
    qty: 5,
    unitPrice: 25,
    gstRate: 5
  }];
  await Order.findOneAndUpdate(
    { orderNumber: 'ORD-DEMO-1001' },
    {
      $setOnInsert: {
        retailerId: retailer._id,
        wholesalerId: wholesaler._id,
        orderNumber: 'ORD-DEMO-1001',
        items: sampleOrderItems,
        subtotal: 125,
        taxAmount: 6.25,
        totalAmount: 131.25,
        status: 'Pending',
        stockDeducted: false
      }
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  await Sale.findOneAndUpdate(
    { wholesalerId: wholesaler._id, invoiceNo: 'INV-DEMO-1001' },
    {
      $setOnInsert: {
        wholesalerId: wholesaler._id,
        retailerId: retailer._id,
        customerName: retailer.businessName,
        invoiceNo: 'INV-DEMO-1001',
        items: [{
          medicineId: medicines['Cetirizine 10mg']._id,
          name: 'Cetirizine 10mg',
          qty: 15,
          unitPrice: 30,
          gstRate: 5
        }],
        subtotal: 450,
        discount: 0,
        taxAmount: 22.5,
        grandTotal: 472.5,
        saleDate: new Date()
      }
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  console.log('\nPharmaFlow demo data seeded.');
  console.log(`Wholesaler: wholesaler@pharmaflow.demo / ${DEMO_PASSWORD}`);
  console.log(`Retailer:   retailer@pharmaflow.demo / ${DEMO_PASSWORD}`);
  console.log('Seed includes expired batches, low-stock batches, a pending order, and a sample sale.');
}

seed()
  .catch(error => {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
