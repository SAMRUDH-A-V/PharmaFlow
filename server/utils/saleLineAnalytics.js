function saleLineAnalyticsStages(wholesalerId, dateField, startDate, endDate) {
  const dateRange = {};
  if (startDate) dateRange.$gte = startDate;
  if (endDate) dateRange.$lt = endDate;

  return [
    {
      $match: {
        wholesalerId,
        ...(Object.keys(dateRange).length ? { [dateField]: dateRange } : {})
      }
    },
    { $unwind: '$items' },
    {
      $lookup: {
        from: 'medicines',
        localField: 'items.medicineId',
        foreignField: '_id',
        as: '_medicine'
      }
    },
    {
      $set: {
        _unitCost: {
          $ifNull: ['$items.unitCost', { $ifNull: [{ $arrayElemAt: ['$_medicine.unitPrice', 0] }, 0] }]
        },
        _netUnitPrice: {
          $multiply: [
            '$items.unitPrice',
            { $subtract: [1, { $divide: [{ $ifNull: ['$discount', 0] }, 100] }] }
          ]
        }
      }
    },
    {
      $set: {
        _lineCost: { $multiply: ['$_unitCost', '$items.qty'] },
        _lineNetSales: { $multiply: ['$_netUnitPrice', '$items.qty'] }
      }
    }
  ];
}

module.exports = { saleLineAnalyticsStages };
