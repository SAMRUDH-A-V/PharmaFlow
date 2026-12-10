const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');

const listRetailers = asyncHandler(async (req, res) => {
  const retailers = await Order.aggregate([
    { $match: { wholesalerId: req.user._id } },
    {
      $group: {
        _id: '$retailerId',
        orders: { $sum: { $cond: [{ $ne: ['$status', 'Cancelled'] }, 1, 0] } },
        totalSpend: {
          $sum: {
            $cond: [{ $ne: ['$status', 'Cancelled'] }, '$totalAmount', 0]
          }
        },
        lastOrderAt: { $max: '$createdAt' }
      }
    },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'account' } },
    { $unwind: '$account' },
    { $match: { 'account.role': 'retailer' } },
    {
      $project: {
        _id: 1,
        name: '$account.businessName',
        contact: '$account.name',
        email: '$account.email',
        phone: '$account.phone',
        address: '$account.address',
        orders: 1,
        totalSpend: 1,
        lastOrderAt: 1
      }
    },
    { $sort: { name: 1 } }
  ]);

  res.json({ retailers });
});

module.exports = { listRetailers };
