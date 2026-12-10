const AppError = require('./AppError');

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('At least one item is required.', 400);
  }
  if (items.length > 100) {
    throw new AppError('A request can contain no more than 100 item lines.', 400);
  }

  const grouped = new Map();
  for (const item of items) {
    const medicineId = item && String(item.medicineId || '');
    const qty = Number(item && item.qty);
    if (!medicineId || !Number.isInteger(qty) || qty < 1) {
      throw new AppError('Each item requires a medicineId and a positive integer qty.', 400);
    }
    grouped.set(medicineId, (grouped.get(medicineId) || 0) + qty);
  }

  return Array.from(grouped, ([medicineId, qty]) => ({ medicineId, qty }));
}

function calculateTotals(items, discountPercent = 0) {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0));
  const discount = Number(discountPercent);
  const discountAmount = roundMoney(subtotal * discount / 100);
  const taxAmount = roundMoney(items.reduce((sum, item) => {
    const lineAfterDiscount = item.unitPrice * item.qty * (1 - discount / 100);
    return sum + lineAfterDiscount * item.gstRate / 100;
  }, 0));

  return {
    subtotal,
    discount,
    taxAmount,
    totalAmount: roundMoney(subtotal - discountAmount + taxAmount)
  };
}

module.exports = { roundMoney, normalizeItems, calculateTotals };
