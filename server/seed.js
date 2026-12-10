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
const REQUIRED_CATEGORIES = [
  'Analgesic', 'Antibiotic', 'Antihistamine', 'Cardiac',
  'Supplement', 'Diabetic Care', 'Gastrointestinal', 'Respiratory'
];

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

  const retailerSeed = [
    {
      email: 'retailer@pharmaflow.demo',
      name: 'City Care Pharmacy Owner',
      businessName: 'City Care Pharmacy',
      phone: '+91 98000 12345',
      address: 'Bengaluru, India'
    },
    {
      email: 'medplus.blr@pharmaflow.demo',
      name: 'Apollo MedPoint Owner',
      businessName: 'Apollo MedPoint Pharmacy',
      phone: '+91 98111 22334',
      address: 'Indiranagar, Bengaluru, India'
    },
    {
      email: 'greenleaf@pharmaflow.demo',
      name: 'GreenLeaf Pharmacy Owner',
      businessName: 'GreenLeaf Health Mart',
      phone: '+91 98222 33445',
      address: 'Jayanagar, Bengaluru, India'
    },
    {
      email: 'lifeline@pharmaflow.demo',
      name: 'LifeLine Pharmacy Owner',
      businessName: 'LifeLine Chemist & Druggist',
      phone: '+91 98333 44556',
      address: 'Basavanagudi, Bengaluru, India'
    }
  ];
  const retailers = {};
  for (const data of retailerSeed) {
    retailers[data.email] = await User.findOneAndUpdate(
      { email: data.email },
      {
        $set: {
          ...data,
          passwordHash,
          role: 'retailer',
          wholesalerId: wholesaler._id
        }
      },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    );
  }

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
    { name: 'Vitamin D3 1000 IU', genericName: 'Cholecalciferol', category: 'Supplement', batchNumber: 'VIT001', manufacturer: 'MedPlus Pharma', stockQty: 350, unitPrice: 48, mrp: 60, gstRate: 5, expiryDays: 12, minStockLevel: 75, supplier: 'MedPlus Pharma' },
    { name: 'Omeprazole 20mg', genericName: 'Omeprazole', category: 'Gastrointestinal', batchNumber: 'OME001', manufacturer: 'Cipla Ltd', stockQty: 100, unitPrice: 24, mrp: 30, gstRate: 5, expiryDays: -15, minStockLevel: 60, supplier: 'Cipla Ltd' },
    { name: 'Metformin 500mg', genericName: 'Metformin', category: 'Diabetic Care', batchNumber: 'MET001', manufacturer: 'LifeCare Labs', stockQty: 7, unitPrice: 28, mrp: 35, gstRate: 5, expiryDays: 300, minStockLevel: 75, supplier: 'LifeCare Labs' },
    { name: 'Atorvastatin 10mg', genericName: 'Atorvastatin', category: 'Cardiac', batchNumber: 'ATO001', stockQty: 180, unitPrice: 45, mrp: 56, gstRate: 5, expiryDays: 420, minStockLevel: 50, supplier: 'Sun Pharma' },
    { name: 'Azithromycin 500mg', genericName: 'Azithromycin', category: 'Antibiotic', batchNumber: 'AZI001', manufacturer: 'Cipla Ltd', stockQty: 8, unitPrice: 75, mrp: 92, gstRate: 5, expiryDays: 480, minStockLevel: 25, supplier: 'Cipla Ltd' },
    { name: 'Ibuprofen 400mg', genericName: 'Ibuprofen', category: 'Analgesic', batchNumber: 'IBU001', manufacturer: 'MedPlus Pharma', stockQty: 420, unitPrice: 18, mrp: 24, gstRate: 5, expiryDays: 450, minStockLevel: 100, supplier: 'MedPlus Pharma' },
    { name: 'Montelukast 10mg', genericName: 'Montelukast', category: 'Respiratory', batchNumber: 'MON001', manufacturer: 'Sun Pharma', stockQty: 60, unitPrice: 54, mrp: 68, gstRate: 5, expiryDays: 20, minStockLevel: 30, supplier: 'Sun Pharma' },
    { name: 'Diclofenac 50mg', genericName: 'Diclofenac', category: 'Analgesic', batchNumber: 'DIC001', manufacturer: 'Cipla Ltd', stockQty: 6, unitPrice: 22, mrp: 28, gstRate: 5, expiryDays: 360, minStockLevel: 20, supplier: 'Cipla Ltd' },
    { name: 'Cefixime 200mg', genericName: 'Cefixime', category: 'Antibiotic', batchNumber: 'CEF001', manufacturer: 'LifeCare Labs', stockQty: 85, unitPrice: 58, mrp: 72, gstRate: 5, expiryDays: 500, minStockLevel: 25, supplier: 'LifeCare Labs' },
    { name: 'Levocetirizine 5mg', genericName: 'Levocetirizine', category: 'Antihistamine', batchNumber: 'LEV001', manufacturer: 'Sun Pharma', stockQty: 140, unitPrice: 16, mrp: 22, gstRate: 5, expiryDays: 390, minStockLevel: 35, supplier: 'Sun Pharma' },
    { name: 'Amlodipine 5mg', genericName: 'Amlodipine', category: 'Cardiac', batchNumber: 'AML001', manufacturer: 'Cipla Ltd', stockQty: 9, unitPrice: 20, mrp: 26, gstRate: 5, expiryDays: 600, minStockLevel: 30, supplier: 'Cipla Ltd' },
    { name: 'Calcium + Vitamin D3', genericName: 'Calcium carbonate and cholecalciferol', category: 'Supplement', batchNumber: 'CAL001', manufacturer: 'MedPlus Pharma', stockQty: 200, unitPrice: 42, mrp: 55, gstRate: 5, expiryDays: 25, minStockLevel: 40, supplier: 'MedPlus Pharma' },
    { name: 'Telmisartan 40mg', genericName: 'Telmisartan', category: 'Cardiac', batchNumber: 'TEL001', manufacturer: 'Sun Pharma', stockQty: 140, unitPrice: 36, mrp: 45, gstRate: 5, expiryDays: 650, minStockLevel: 40, supplier: 'Sun Pharma' },
    { name: 'Fexofenadine 120mg', genericName: 'Fexofenadine', category: 'Antihistamine', batchNumber: 'FEX001', manufacturer: 'LifeCare Labs', stockQty: 90, unitPrice: 38, mrp: 48, gstRate: 5, expiryDays: 18, minStockLevel: 25, supplier: 'LifeCare Labs' },
    { name: 'Vitamin B-Complex', genericName: 'B vitamins', category: 'Supplement', batchNumber: 'BCO001', manufacturer: 'MedPlus Pharma', stockQty: 70, unitPrice: 20, mrp: 26, gstRate: 5, expiryDays: -12, minStockLevel: 20, supplier: 'MedPlus Pharma' }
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
    { number: '3001', retailerEmail: 'retailer@pharmaflow.demo', daysAgo: 9, status: 'Delivered', items: [{ batchNumber: 'PCT001', qty: 30 }, { batchNumber: 'CET001', qty: 12 }] },
    { number: '3002', retailerEmail: 'medplus.blr@pharmaflow.demo', daysAgo: 8, status: 'Delivered', items: [{ batchNumber: 'AMX001', qty: 12 }, { batchNumber: 'IBU001', qty: 18 }] },
    { number: '3003', retailerEmail: 'greenleaf@pharmaflow.demo', daysAgo: 7, status: 'Delivered', items: [{ batchNumber: 'ATO001', qty: 10 }, { batchNumber: 'TEL001', qty: 12 }] },
    { number: '3004', retailerEmail: 'lifeline@pharmaflow.demo', daysAgo: 6, status: 'Delivered', items: [{ batchNumber: 'MET001', qty: 5 }, { batchNumber: 'CET001', qty: 8 }] },
    { number: '3005', retailerEmail: 'retailer@pharmaflow.demo', daysAgo: 5, status: 'Delivered', items: [{ batchNumber: 'CEF001', qty: 10 }, { batchNumber: 'LEV001', qty: 6 }] },
    { number: '3006', retailerEmail: 'medplus.blr@pharmaflow.demo', daysAgo: 4, status: 'Dispatched', items: [{ batchNumber: 'TEL001', qty: 8 }, { batchNumber: 'CEF001', qty: 6 }] },
    { number: '3007', retailerEmail: 'greenleaf@pharmaflow.demo', daysAgo: 3, status: 'Approved', items: [{ batchNumber: 'ATO001', qty: 6 }, { batchNumber: 'CAL001', qty: 10 }] },
    { number: '3008', retailerEmail: 'lifeline@pharmaflow.demo', daysAgo: 1, status: 'Pending', items: [{ batchNumber: 'AZI001', qty: 5 }, { batchNumber: 'FEX001', qty: 8 }] }
  ];
  const orderNumbers = [
    'ORD-DEMO-1001',
    ...['2001', '2002', '2003', '2004', '2005'].map(number => `ORD-DEMO-${number}`),
    ...orderSeed.map(order => `ORD-DEMO-${order.number}`)
  ];
  await Order.deleteMany({ wholesalerId: wholesaler._id, orderNumber: { $in: orderNumbers } });

  const orderDocuments = orderSeed.map(data => {
    const items = orderItems(data.items, medicinesByBatch);
    const totals = calculateTotals(items);
    const createdAt = daysFromNow(-data.daysAgo);
    return {
      retailerId: retailers[data.retailerEmail]._id,
      wholesalerId: wholesaler._id,
      orderNumber: `ORD-DEMO-${data.number}`,
      items,
      subtotal: totals.subtotal,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      status: data.status,
      stockDeducted: ['Approved', 'Dispatched', 'Delivered'].includes(data.status),
      createdAt,
      updatedAt: createdAt
    };
  });
  await Order.insertMany(orderDocuments);

  const deliveredOrders = orderDocuments.filter(order => order.status === 'Delivered');
  const saleDocuments = deliveredOrders.map(order => {
    const totals = calculateTotals(order.items);
    const retailer = retailerSeed.find(account => retailers[account.email]._id.equals(order.retailerId));
    return {
      wholesalerId: wholesaler._id,
      retailerId: order.retailerId,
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
  const extraSaleItems = orderItems(
    [{ batchNumber: 'TEL001', qty: 12 }, { batchNumber: 'CET001', qty: 10 }],
    medicinesByBatch
  );
  const extraSaleTotals = calculateTotals(extraSaleItems);
  const extraSaleDate = daysFromNow(-2);
  saleDocuments.push({
    wholesalerId: wholesaler._id,
    retailerId: retailers['greenleaf@pharmaflow.demo']._id,
    customerName: 'GreenLeaf Health Mart',
    invoiceNo: 'INV-DEMO-3006',
    items: extraSaleItems,
    subtotal: extraSaleTotals.subtotal,
    discount: 0,
    taxAmount: extraSaleTotals.taxAmount,
    grandTotal: extraSaleTotals.totalAmount,
    saleDate: extraSaleDate,
    createdAt: extraSaleDate,
    updatedAt: extraSaleDate
  });
  const invoiceNumbers = [
    'INV-DEMO-1001',
    ...['2001', '2002', '2003'].map(number => `INV-DEMO-${number}`),
    ...saleDocuments.map(sale => sale.invoiceNo)
  ];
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

  const seedMedicineFilter = {
    wholesalerId: wholesaler._id,
    $or: medicineSeed.map(medicine => ({
      name: medicine.name,
      batchNumber: medicine.batchNumber
    }))
  };
  const seededOrderNumbers = orderSeed.map(order => `ORD-DEMO-${order.number}`);
  const seededInvoiceNumbers = saleDocuments.map(sale => sale.invoiceNo);
  const seededRetailerIds = Object.values(retailers).map(retailer => retailer._id);
  const thirtyDaysFromNow = daysFromNow(30);
  const [medicineCount, nearExpiryCount, expiredCount, lowStockCount, healthyCount,
    retailerCount, linkedRetailerCount, retailersWithOrders, orderCount, recentOrderCount,
    saleCount, purchaseCount, categoryNames] = await Promise.all([
    Medicine.countDocuments(seedMedicineFilter),
    Medicine.countDocuments({
      ...seedMedicineFilter,
      stockQty: { $gt: 0 },
      expiryDate: { $gt: new Date(), $lte: thirtyDaysFromNow }
    }),
    Medicine.countDocuments({ ...seedMedicineFilter, expiryDate: { $lte: new Date() } }),
    Medicine.countDocuments({
      ...seedMedicineFilter,
      $expr: { $and: [{ $gt: ['$stockQty', 0] }, { $lt: ['$stockQty', '$minStockLevel'] }] }
    }),
    Medicine.countDocuments({
      ...seedMedicineFilter,
      stockQty: { $gt: 0 },
      expiryDate: { $gt: daysFromNow(180), $lte: daysFromNow(730) },
      $expr: { $gt: ['$stockQty', '$minStockLevel'] }
    }),
    User.countDocuments({ _id: { $in: seededRetailerIds }, role: 'retailer' }),
    User.countDocuments({
      _id: { $in: seededRetailerIds },
      role: 'retailer',
      wholesalerId: wholesaler._id
    }),
    Order.distinct('retailerId', { wholesalerId: wholesaler._id, orderNumber: { $in: seededOrderNumbers } }),
    Order.countDocuments({ wholesalerId: wholesaler._id, orderNumber: { $in: seededOrderNumbers } }),
    Order.countDocuments({
      wholesalerId: wholesaler._id,
      orderNumber: { $in: seededOrderNumbers },
      createdAt: { $gte: daysFromNow(-10) }
    }),
    Sale.countDocuments({ wholesalerId: wholesaler._id, invoiceNo: { $in: seededInvoiceNumbers } }),
    Purchase.countDocuments({ wholesalerId: wholesaler._id, invoiceNo: { $in: purchaseInvoices } }),
    Medicine.distinct('category', seedMedicineFilter)
  ]);
  const orderStatuses = {};
  for (const status of ['Pending', 'Approved', 'Dispatched', 'Delivered']) {
    orderStatuses[status] = await Order.countDocuments({
      wholesalerId: wholesaler._id,
      orderNumber: { $in: seededOrderNumbers },
      status
    });
  }

  const hasAllCategories = REQUIRED_CATEGORIES.every(category => categoryNames.includes(category));
  if (
    medicineCount !== medicineSeed.length ||
    nearExpiryCount !== 4 ||
    expiredCount !== 2 ||
    lowStockCount !== 4 ||
    healthyCount !== 8 ||
    retailerCount !== 4 ||
    linkedRetailerCount !== 4 ||
    retailersWithOrders.length !== 4 ||
    orderCount !== orderSeed.length ||
    recentOrderCount !== orderSeed.length ||
    saleCount !== 6 ||
    purchaseCount !== purchaseSeed.length ||
    !hasAllCategories ||
    orderStatuses.Pending !== 1 ||
    orderStatuses.Approved !== 1 ||
    orderStatuses.Dispatched !== 1 ||
    orderStatuses.Delivered !== 5
  ) {
    throw new Error('Seed verification failed: demo records did not match the expected scenario counts.');
  }

  console.log('\nPharmaFlow demo data seeded and verified.');
  console.log(`Wholesaler: wholesaler@pharmaflow.demo / ${DEMO_PASSWORD}`);
  console.log(`Retailers: ${retailerSeed.map(retailer => retailer.email).join(', ')}`);
  console.log(`Verified: ${medicineCount} batches; ${nearExpiryCount} near expiry; ${expiredCount} expired; ${lowStockCount} low stock; ${healthyCount} healthy; ${retailerCount} retailers (${linkedRetailerCount} demo-linked); ${orderCount} orders; ${saleCount} sales; ${purchaseCount} purchases.`);
}

seed()
  .catch(error => {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
