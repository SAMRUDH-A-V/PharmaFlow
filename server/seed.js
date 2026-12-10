require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Medicine = require('./models/Medicine');
const Supplier = require('./models/Supplier');
const Purchase = require('./models/Purchase');
const Sale = require('./models/Sale');
const Order = require('./models/Order');
const { calculateTotals, roundMoney } = require('./utils/commerce');

const DEMO_PASSWORD = 'PharmaFlowDemo!2026';

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function orderItems(lines, medicinesByBatch) {
  return lines.map(({ batchNumber, qty }) => {
    const medicine = medicinesByBatch[batchNumber];
    return {
      medicineId: medicine._id,
      name: medicine.name,
      qty,
      unitPrice: medicine.unitPrice,
      gstRate: medicine.gstRate
    };
  });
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
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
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
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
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
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    );
  }

  const medicineSeed = [
    { name: 'Paracetamol 500mg', genericName: 'Paracetamol', category: 'Analgesic', batchNumber: 'PCT001', manufacturer: 'MedPlus Pharma', stockQty: 500, unitPrice: 15, mrp: 20, gstRate: 5, expiryDays: 240, minStockLevel: 100, supplier: 'MedPlus Pharma' },
    { name: 'Amoxicillin 250mg', genericName: 'Amoxicillin', category: 'Antibiotic', batchNumber: 'AMX001', manufacturer: 'LifeCare Labs', stockQty: 120, unitPrice: 32, mrp: 40, gstRate: 5, expiryDays: 400, minStockLevel: 30, supplier: 'LifeCare Labs' },
    { name: 'Cetirizine 10mg', genericName: 'Cetirizine', category: 'Antihistamine', batchNumber: 'CET001', manufacturer: 'Sun Pharma', stockQty: 800, unitPrice: 12, mrp: 18, gstRate: 5, expiryDays: 320, minStockLevel: 100, supplier: 'Sun Pharma' },
    { name: 'Vitamin D3 1000 IU', genericName: 'Cholecalciferol', category: 'Supplement', batchNumber: 'VIT001', manufacturer: 'MedPlus Pharma', stockQty: 350, unitPrice: 48, mrp: 60, gstRate: 5, expiryDays: 35, minStockLevel: 75, supplier: 'MedPlus Pharma' },
    { name: 'Omeprazole 20mg', genericName: 'Omeprazole', category: 'Gastrointestinal', batchNumber: 'OME001', manufacturer: 'Cipla Ltd', stockQty: 50, unitPrice: 24, mrp: 30, gstRate: 5, expiryDays: -15, minStockLevel: 60, supplier: 'Cipla Ltd' },
    { name: 'Metformin 500mg', genericName: 'Metformin', category: 'Diabetic Care', batchNumber: 'MET001', manufacturer: 'LifeCare Labs', stockQty: 300, unitPrice: 28, mrp: 35, gstRate: 5, expiryDays: 300, minStockLevel: 75, supplier: 'LifeCare Labs' },
    { name: 'Atorvastatin 10mg', genericName: 'Atorvastatin', category: 'Cardiac', batchNumber: 'ATO001', manufacturer: 'Sun Pharma', stockQty: 180, unitPrice: 45, mrp: 56, gstRate: 5, expiryDays: 420, minStockLevel: 50, supplier: 'Sun Pharma' },
    { name: 'Azithromycin 500mg', genericName: 'Azithromycin', category: 'Antibiotic', batchNumber: 'AZI001', manufacturer: 'Cipla Ltd', stockQty: 8, unitPrice: 75, mrp: 92, gstRate: 5, expiryDays: 480, minStockLevel: 25, supplier: 'Cipla Ltd' },
    { name: 'Ibuprofen 400mg', genericName: 'Ibuprofen', category: 'Analgesic', batchNumber: 'IBU001', manufacturer: 'MedPlus Pharma', stockQty: 420, unitPrice: 18, mrp: 24, gstRate: 5, expiryDays: 450, minStockLevel: 100, supplier: 'MedPlus Pharma' },
    { name: 'Montelukast 10mg', genericName: 'Montelukast', category: 'Respiratory', batchNumber: 'MON001', manufacturer: 'Sun Pharma', stockQty: 60, unitPrice: 54, mrp: 68, gstRate: 5, expiryDays: 52, minStockLevel: 30, supplier: 'Sun Pharma' },
    { name: 'Diclofenac 50mg', genericName: 'Diclofenac', category: 'Analgesic', batchNumber: 'DIC001', manufacturer: 'Cipla Ltd', stockQty: 6, unitPrice: 22, mrp: 28, gstRate: 5, expiryDays: 360, minStockLevel: 20, supplier: 'Cipla Ltd' },
    { name: 'Cefixime 200mg', genericName: 'Cefixime', category: 'Antibiotic', batchNumber: 'CEF001', manufacturer: 'LifeCare Labs', stockQty: 85, unitPrice: 58, mrp: 72, gstRate: 5, expiryDays: 500, minStockLevel: 25, supplier: 'LifeCare Labs' },
    { name: 'Levocetirizine 5mg', genericName: 'Levocetirizine', category: 'Antihistamine', batchNumber: 'LEV001', manufacturer: 'Sun Pharma', stockQty: 140, unitPrice: 16, mrp: 22, gstRate: 5, expiryDays: 390, minStockLevel: 35, supplier: 'Sun Pharma' },
    { name: 'Amlodipine 5mg', genericName: 'Amlodipine', category: 'Cardiac', batchNumber: 'AML001', manufacturer: 'Cipla Ltd', stockQty: 9, unitPrice: 20, mrp: 26, gstRate: 5, expiryDays: 600, minStockLevel: 30, supplier: 'Cipla Ltd' },
    { name: 'Calcium + Vitamin D3', genericName: 'Calcium carbonate and cholecalciferol', category: 'Supplement', batchNumber: 'CAL001', manufacturer: 'MedPlus Pharma', stockQty: 200, unitPrice: 42, mrp: 55, gstRate: 5, expiryDays: 440, minStockLevel: 40, supplier: 'MedPlus Pharma' }
  ];

  const medicinesByBatch = {};
  for (const data of medicineSeed) {
    const { expiryDays, supplier, ...medicineData } = data;
    medicinesByBatch[data.batchNumber] = await Medicine.findOneAndUpdate(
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
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    );
  }

  const orderSeed = [
    { number: '2001', daysAgo: 9, status: 'Delivered', stockDeducted: true, items: [{ batchNumber: 'PCT001', qty: 30 }, { batchNumber: 'CET001', qty: 12 }] },
    { number: '2002', daysAgo: 7, status: 'Delivered', stockDeducted: true, items: [{ batchNumber: 'AMX001', qty: 12 }, { batchNumber: 'IBU001', qty: 18 }] },
    { number: '2003', daysAgo: 4, status: 'Delivered', stockDeducted: true, items: [{ batchNumber: 'ATO001', qty: 10 }, { batchNumber: 'MET001', qty: 15 }] },
    { number: '2004', daysAgo: 2, status: 'Dispatched', stockDeducted: true, items: [{ batchNumber: 'AML001', qty: 8 }, { batchNumber: 'CAL001', qty: 10 }] },
    { number: '2005', daysAgo: 1, status: 'Pending', stockDeducted: false, items: [{ batchNumber: 'AZI001', qty: 5 }, { batchNumber: 'CEF001', qty: 10 }] }
  ];
  const orderNumbers = ['ORD-DEMO-1001', ...orderSeed.map(order => `ORD-DEMO-${order.number}`)];
  await Order.deleteMany({ wholesalerId: wholesaler._id, orderNumber: { $in: orderNumbers } });

  const orderDocuments = orderSeed.map(data => {
    const items = orderItems(data.items, medicinesByBatch);
    const totals = calculateTotals(items);
    const createdAt = daysFromNow(-data.daysAgo);
    return {
      retailerId: retailer._id,
      wholesalerId: wholesaler._id,
      orderNumber: `ORD-DEMO-${data.number}`,
      items,
      subtotal: totals.subtotal,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      status: data.status,
      stockDeducted: data.stockDeducted,
      createdAt,
      updatedAt: createdAt
    };
  });
  await Order.insertMany(orderDocuments);

  const deliveredOrders = orderDocuments.filter(order => order.status === 'Delivered');
  const saleDocuments = deliveredOrders.map(order => {
    const totals = calculateTotals(order.items);
    return {
      wholesalerId: wholesaler._id,
      retailerId: retailer._id,
      customerName: retailer.businessName,
      invoiceNo: order.orderNumber.replace('ORD-', 'INV-'),
      items: order.items,
      subtotal: totals.subtotal,
      discount: 0,
      taxAmount: totals.taxAmount,
      grandTotal: totals.totalAmount,
      saleDate: order.createdAt,
      createdAt: order.createdAt,
      updatedAt: order.createdAt
    };
  });
  const invoiceNumbers = ['INV-DEMO-1001', ...saleDocuments.map(sale => sale.invoiceNo)];
  await Sale.deleteMany({ wholesalerId: wholesaler._id, invoiceNo: { $in: invoiceNumbers } });
  await Sale.insertMany(saleDocuments);

  const purchaseSeed = [
    { number: '2001', daysAgo: 45, supplier: 'MedPlus Pharma', items: [{ batchNumber: 'PCT001', qty: 600, unitCost: 9 }, { batchNumber: 'IBU001', qty: 500, unitCost: 11 }] },
    { number: '2002', daysAgo: 24, supplier: 'LifeCare Labs', items: [{ batchNumber: 'AMX001', qty: 220, unitCost: 21 }, { batchNumber: 'CEF001', qty: 120, unitCost: 39 }] },
    { number: '2003', daysAgo: 11, supplier: 'Sun Pharma', items: [{ batchNumber: 'CET001', qty: 900, unitCost: 7 }, { batchNumber: 'ATO001', qty: 220, unitCost: 33 }] }
  ];
  const purchaseInvoices = purchaseSeed.map(purchase => `PUR-DEMO-${purchase.number}`);
  await Purchase.deleteMany({ wholesalerId: wholesaler._id, invoiceNo: { $in: purchaseInvoices } });
  const purchaseDocuments = purchaseSeed.map(data => {
    const items = data.items.map(item => ({
      medicineId: medicinesByBatch[item.batchNumber]._id,
      batchNumber: item.batchNumber,
      qty: item.qty,
      unitCost: item.unitCost,
      expiryDate: medicinesByBatch[item.batchNumber].expiryDate
    }));
    const purchaseDate = daysFromNow(-data.daysAgo);
    return {
      wholesalerId: wholesaler._id,
      supplierId: suppliers[data.supplier]._id,
      invoiceNo: `PUR-DEMO-${data.number}`,
      items,
      totalAmount: roundMoney(items.reduce((total, item) => total + item.qty * item.unitCost, 0)),
      purchaseDate,
      createdAt: purchaseDate,
      updatedAt: purchaseDate
    };
  });
  await Purchase.insertMany(purchaseDocuments);

  const [medicineCount, orderCount, saleCount, purchaseCount] = await Promise.all([
    Medicine.countDocuments({
      wholesalerId: wholesaler._id,
      $or: medicineSeed.map(medicine => ({
        name: medicine.name,
        batchNumber: medicine.batchNumber
      }))
    }),
    Order.countDocuments({ wholesalerId: wholesaler._id, orderNumber: { $in: orderNumbers.slice(1) } }),
    Sale.countDocuments({ wholesalerId: wholesaler._id, invoiceNo: { $in: saleDocuments.map(sale => sale.invoiceNo) } }),
    Purchase.countDocuments({ wholesalerId: wholesaler._id, invoiceNo: { $in: purchaseInvoices } })
  ]);
  if (
    medicineCount !== medicineSeed.length ||
    orderCount !== orderSeed.length ||
    saleCount !== deliveredOrders.length ||
    purchaseCount !== purchaseSeed.length
  ) {
    throw new Error('Seed verification failed: inserted demo record counts did not match expectations.');
  }

  console.log('\nPharmaFlow demo data seeded and verified.');
  console.log(`Wholesaler: wholesaler@pharmaflow.demo / ${DEMO_PASSWORD}`);
  console.log(`Retailer:   retailer@pharmaflow.demo / ${DEMO_PASSWORD}`);
  console.log(`Verified demo records: ${medicineCount} medicine batches, ${orderCount} orders, ${saleCount} sales, ${purchaseCount} purchases.`);
}

seed()
  .catch(error => {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
