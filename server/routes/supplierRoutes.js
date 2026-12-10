const express = require('express');
const {
  listSuppliers, createSupplier, updateSupplier, deleteSupplier
} = require('../controllers/supplierController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('wholesaler'));
router.route('/')
  .get(listSuppliers)
  .post(createSupplier);
router.route('/:id')
  .patch(updateSupplier)
  .delete(deleteSupplier);

module.exports = router;
