const express = require('express');
const { listSales, createSale } = require('../controllers/salesController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('wholesaler'));
router.route('/')
  .get(listSales)
  .post(createSale);

module.exports = router;
