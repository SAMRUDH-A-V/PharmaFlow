const express = require('express');
const {
  listOrders, getOrder, createOrder, updateOrderStatus
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', listOrders);
router.post('/', authorize('retailer'), createOrder);
router.get('/:id', getOrder);
router.patch('/:id/status', authorize('wholesaler'), updateOrderStatus);

module.exports = router;
