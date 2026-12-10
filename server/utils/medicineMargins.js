function purchaseCostPipeline(wholesalerId) {
  return [
    { $match: { wholesalerId } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.medicineId',
        qty: { $sum: '$items.qty' },
        totalCost: { $sum: { $multiply: ['$items.qty', '$items.unitCost'] } }
      }
    }
  ];
}

function calculateMedicineMargins(medicines, purchaseCostRows) {
  const costsByMedicine = new Map(
    purchaseCostRows.map(row => [String(row._id), row])
  );

  return medicines.map(medicine => {
    const purchaseCosts = costsByMedicine.get(String(medicine._id));
    const unitCost = purchaseCosts && purchaseCosts.qty > 0
      ? purchaseCosts.totalCost / purchaseCosts.qty
      : Number(medicine.unitPrice) || 0;
    const mrp = Number(medicine.mrp) || 0;
    const profitPerUnit = mrp - unitCost;
    return {
      _id: medicine._id,
      name: medicine.name,
      batchNumber: medicine.batchNumber,
      barcode: medicine.barcode || '',
      stockQty: Number(medicine.stockQty) || 0,
      mrp,
      unitCost: Math.round(unitCost * 100) / 100,
      profitPerUnit: Math.round(profitPerUnit * 100) / 100,
      marginPercent: mrp > 0 ? Math.round((profitPerUnit / mrp) * 10000) / 100 : 0
    };
  });
}

module.exports = { calculateMedicineMargins, purchaseCostPipeline };
