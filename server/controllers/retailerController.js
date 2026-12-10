const Order = require('../models/Order');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const listRetailers = asyncHandler(async (req, res) => {
  const [orderedRetailers, linkedRetailers] = await Promise.all([
    Order.aggregate([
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
      }
    ]),
    User.find({ role: 'retailer', wholesalerId: req.user._id })
      .select('name businessName email phone address')
      .lean()
  ]);
  const retailersById = new Map(
    orderedRetailers.map(retailer => [String(retailer._id), retailer])
  );
  for (const account of linkedRetailers) {
    const id = String(account._id);
    if (!retailersById.has(id)) {
      retailersById.set(id, {
        _id: account._id,
        name: account.businessName || account.name,
        contact: account.name,
        email: account.email,
        phone: account.phone,
        address: account.address,
        orders: 0,
        totalSpend: 0,
        lastOrderAt: null
      });
    }
  }
  const retailers = Array.from(retailersById.values())
    .sort((left, right) => String(left.name || '').localeCompare(String(right.name || '')));

  res.json({ retailers });
});

module.exports = { listRetailers };
