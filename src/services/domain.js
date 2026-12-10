export function medicineFromApi(medicine) {
  const expiryDate = medicine.expiryDate ? new Date(medicine.expiryDate) : null;
  return {
    ...medicine,
    id: medicine._id,
    batch: medicine.batchNumber || '',
    barcode: medicine.barcode || '',
    expiry: expiryDate && !Number.isNaN(expiryDate.getTime())
      ? expiryDate.toISOString().slice(0, 10)
      : '',
    stock: Number(medicine.stockQty) || 0,
    price: Number(medicine.unitPrice) || 0,
    sellingPrice: Number(medicine.unitPrice) || 0,
    purchasePrice: Number(medicine.unitPrice) || 0,
    supplier: medicine.supplierId && medicine.supplierId.name ? medicine.supplierId.name : '',
    isExpired: medicine.isExpired === true || (expiryDate && expiryDate <= new Date())
  };
}

export function orderFromApi(order) {
  const items = (order.items || []).map(item => ({
    id: item.medicineId && item.medicineId._id ? item.medicineId._id : item.medicineId,
    name: item.name,
    price: Number(item.unitPrice) || 0,
    qty: Number(item.qty) || 0
  }));
  const dateValue = order.createdAt || order.updatedAt;
  return {
    ...order,
    id: order.orderNumber || order._id,
    mongoId: order._id,
    medicine: items.map(item => `${item.name} (${item.qty}x)`).join(', '),
    qty: items.reduce((total, item) => total + item.qty, 0),
    total: Number(order.totalAmount) || 0,
    date: dateValue ? new Date(dateValue).toLocaleDateString() : '',
    items
  };
}
