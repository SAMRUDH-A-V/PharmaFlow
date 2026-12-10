const express = require('express');
const { listPurchases, createPurchase } = require('../controllers/purchaseController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('wholesaler'));
router.route('/')
  .get(listPurchases)
  .post(createPurchase);

module.exports = router;
