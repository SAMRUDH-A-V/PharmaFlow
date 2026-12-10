const Medicine = require('../models/Medicine');
const Order = require('../models/Order');
const Purchase = require('../models/Purchase');
const Sale = require('../models/Sale');
const asyncHandler = require('../utils/asyncHandler');
const { saleLineAnalyticsStages } = require('../utils/saleLineAnalytics');
const { calculateMedicineMargins, purchaseCostPipeline } = require('../utils/medicineMargins');

function monthLabel(year, month) {
  return new Date(year, month - 1, 1).toLocaleString('en', { month: 'short' });
}

const getSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const inThirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  if (req.user.role !== 'wholesaler') {
    const [availableMedicines, orderRows] = await Promise.all([
      Medicine.countDocuments({ isActive: true, stockQty: { $gt: 0 }, expiryDate: { $gt: now } }),
      Order.aggregate([
        { $match: { retailerId: req.user._id } },
        { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$totalAmount' } } }
      ])
    ]);
    res.json({
      summary: {
        availableMedicines,
        ordersByStatus: Object.fromEntries(
          orderRows.map(row => [row._id, { count: row.count, value: row.value }])
        )
      }
    });
    return;
  }

  const owner = req.user._id;
  let requestedMonths = 6;
  let firstMonth = new Date(now.getFullYear(), now.getMonth() - requestedMonths + 1, 1);
  if (req.query.period === 'quarter') {
    firstMonth = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
    requestedMonths = now.getMonth() - firstMonth.getMonth() + 1;
  } else if (req.query.period === 'year') {
    firstMonth = new Date(now.getFullYear(), 0, 1);
    requestedMonths = now.getMonth() + 1;
  }
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const [revenueRows, purchaseRows, stockRows, expiringSoonCount, expiredCount,
    orderRows, monthlySalesRows, monthlyPurchaseRows, monthlyCostRows, topMedicines,
    saleProfitRows, medicineRows, purchaseCostRows, recentSales, recentPurchases] = await Promise.all([
    Sale.aggregate([
      { $match: { wholesalerId: owner } },
      { $group: { _id: null, revenue: { $sum: '$grandTotal' }, salesCount: { $sum: 1 } } }
    ]),
    Purchase.aggregate([
      { $match: { wholesalerId: owner } },
      { $group: { _id: null, purchaseSpend: { $sum: '$totalAmount' }, purchaseCount: { $sum: 1 } } }
    ]),
    Medicine.aggregate([
      { $match: { wholesalerId: owner, isActive: true } },
      {
        $group: {
          _id: null,
          medicineCount: { $sum: 1 },
          inventoryValue: { $sum: { $multiply: ['$stockQty', '$unitPrice'] } },
          inStockCount: { $sum: { $cond: [{ $gt: ['$stockQty', '$minStockLevel'] }, 1, 0] } },
          lowStockCount: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$stockQty', 0] }, { $lte: ['$stockQty', '$minStockLevel'] }] },
                1,
                0
              ]
            }
          },
          outOfStockCount: { $sum: { $cond: [{ $eq: ['$stockQty', 0] }, 1, 0] } }
        }
      }
    ]),
    Medicine.countDocuments({
      wholesalerId: owner,
      isActive: true,
      stockQty: { $gt: 0 },
      expiryDate: { $gt: now, $lte: inThirtyDays }
    }),
    Medicine.countDocuments({ wholesalerId: owner, isActive: true, expiryDate: { $lte: now } }),
    Order.aggregate([
      { $match: { wholesalerId: owner } },
      { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$totalAmount' } } }
    ]),
    Sale.aggregate([
      { $match: { wholesalerId: owner, saleDate: { $gte: firstMonth, $lt: nextMonth } } },
      {
        $group: {
          _id: { year: { $year: '$saleDate' }, month: { $month: '$saleDate' } },
          sales: { $sum: '$grandTotal' }
        }
      }
    ]),
    Purchase.aggregate([
      { $match: { wholesalerId: owner, purchaseDate: { $gte: firstMonth, $lt: nextMonth } } },
      {
        $group: {
          _id: { year: { $year: '$purchaseDate' }, month: { $month: '$purchaseDate' } },
          purchases: { $sum: '$totalAmount' }
        }
      }
    ]),
    Sale.aggregate([
      ...saleLineAnalyticsStages(owner, 'saleDate', firstMonth, nextMonth),
      {
        $group: {
          _id: { year: { $year: '$saleDate' }, month: { $month: '$saleDate' } },
          netSales: { $sum: '$_lineNetSales' },
          costOfGoodsSold: { $sum: '$_lineCost' }
        }
      }
    ]),
    Sale.aggregate([
      { $match: { wholesalerId: owner } },
      { $unwind: '$items' },
      { $group: { _id: '$items.name', units: { $sum: '$items.qty' } } },
      { $sort: { units: -1 } },
      { $limit: 5 }
    ]),
    Sale.aggregate([
      ...saleLineAnalyticsStages(owner, 'saleDate'),
      {
        $group: {
          _id: '$items.name',
          units: { $sum: '$items.qty' },
          netSales: { $sum: '$_lineNetSales' },
          costOfGoodsSold: { $sum: '$_lineCost' }
        }
      },
      {
        $project: {
          _id: 0,
          medicineName: '$_id',
          units: 1,
          netSales: { $round: ['$netSales', 2] },
          costOfGoodsSold: { $round: ['$costOfGoodsSold', 2] },
          grossProfit: { $round: [{ $subtract: ['$netSales', '$costOfGoodsSold'] }, 2] }
        }
      },
      { $sort: { grossProfit: -1, units: -1, medicineName: 1 } },
      { $limit: 10 }
    ]),
    Medicine.find({ wholesalerId: owner, isActive: true })
      .select('name batchNumber barcode stockQty unitPrice mrp')
      .sort({ name: 1, batchNumber: 1 })
      .lean(),
    Purchase.aggregate(purchaseCostPipeline(owner)),
    Sale.find({ wholesalerId: owner }).sort({ saleDate: -1 }).limit(5).lean(),
    Purchase.find({ wholesalerId: owner })
      .populate('supplierId', 'name')
      .populate('items.medicineId', 'name')
      .sort({ purchaseDate: -1 })
      .limit(5)
      .lean()
  ]);

  const salesByMonth = new Map(monthlySalesRows.map(row => [
    `${row._id.year}-${row._id.month}`,
    row.sales
  ]));
  const purchasesByMonth = new Map(monthlyPurchaseRows.map(row => [
    `${row._id.year}-${row._id.month}`,
    row.purchases
  ]));
  const costByMonth = new Map(monthlyCostRows.map(row => [
    `${row._id.year}-${row._id.month}`,
    row
  ]));
  const monthlySales = [];
  const monthlyPurchases = [];
  for (let offset = 0; offset < requestedMonths; offset += 1) {
    const date = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + offset, 1);
    const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
    const costRow = costByMonth.get(key);
    const netSales = costRow ? costRow.netSales : 0;
    const costOfGoodsSold = costRow ? costRow.costOfGoodsSold : 0;
    monthlySales.push({
      month: monthLabel(date.getFullYear(), date.getMonth() + 1),
      sales: salesByMonth.get(key) || 0,
      netSales,
      costOfGoodsSold,
      grossProfit: netSales - costOfGoodsSold
    });
    monthlyPurchases.push({ month: monthLabel(date.getFullYear(), date.getMonth() + 1), purchases: purchasesByMonth.get(key) || 0 });
  }

  const medicineMargins = calculateMedicineMargins(medicineRows, purchaseCostRows);
  const topMarginMedicines = [...medicineMargins]
    .sort((a, b) => b.profitPerUnit - a.profitPerUnit || b.marginPercent - a.marginPercent)
    .slice(0, 5);
  const lowMarginMedicines = [...medicineMargins]
    .sort((a, b) => a.profitPerUnit - b.profitPerUnit || a.marginPercent - b.marginPercent)
    .slice(0, 5);

  const recentActivity = [
    ...recentSales.map(sale => ({
      id: `sale-${sale._id}`,
      medicine: sale.items.map(item => item.name).join(', '),
      type: 'Sale',
      quantity: sale.items.reduce((total, item) => total + item.qty, 0),
      amount: sale.grandTotal,
      date: sale.saleDate
    })),
    ...recentPurchases.map(purchase => ({
      id: `purchase-${purchase._id}`,
      medicine: purchase.items.map(item => item.medicineId && item.medicineId.name).filter(Boolean).join(', '),
      type: 'Purchase',
      quantity: purchase.items.reduce((total, item) => total + item.qty, 0),
      amount: purchase.totalAmount,
      date: purchase.purchaseDate,
      supplier: purchase.supplierId && purchase.supplierId.name
    }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  res.json({
    summary: {
      revenue: revenueRows[0] ? revenueRows[0].revenue : 0,
      salesCount: revenueRows[0] ? revenueRows[0].salesCount : 0,
      purchaseSpend: purchaseRows[0] ? purchaseRows[0].purchaseSpend : 0,
      purchaseCount: purchaseRows[0] ? purchaseRows[0].purchaseCount : 0,
      medicineCount: stockRows[0] ? stockRows[0].medicineCount : 0,
      inventoryValue: stockRows[0] ? stockRows[0].inventoryValue : 0,
      inStockCount: stockRows[0] ? stockRows[0].inStockCount : 0,
      lowStockCount: stockRows[0] ? stockRows[0].lowStockCount : 0,
      outOfStockCount: stockRows[0] ? stockRows[0].outOfStockCount : 0,
      expiringSoonCount,
      expiredCount,
      ordersByStatus: Object.fromEntries(
        orderRows.map(row => [row._id, { count: row.count, value: row.value }])
      ),
      monthlySales,
      monthlyPurchases,
      topMarginMedicines,
      lowMarginMedicines,
      topProfitMedicines: saleProfitRows.slice(0, 5),
      topMedicines,
      recentActivity
    }
  });
});

module.exports = { getSummary };
