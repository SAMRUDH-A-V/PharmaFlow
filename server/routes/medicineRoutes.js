const express = require('express');
const {
  listMedicines, getMedicine, createMedicine, updateMedicine, deleteMedicine
} = require('../controllers/medicineController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', listMedicines);
router.get('/:id', getMedicine);
router.post('/', authorize('wholesaler'), createMedicine);
router.patch('/:id', authorize('wholesaler'), updateMedicine);
router.delete('/:id', authorize('wholesaler'), deleteMedicine);

module.exports = router;
