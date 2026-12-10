const express = require('express');
const { listRetailers } = require('../controllers/retailerController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, authorize('wholesaler'), listRetailers);

module.exports = router;
