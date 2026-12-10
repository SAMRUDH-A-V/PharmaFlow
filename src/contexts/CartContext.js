import React, { createContext, useContext, useState, useEffect } from 'react';

const STORAGE_KEY = 'pharmaflow_cart';

function getInitialCart() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter(item =>
          item &&
          /^[a-f\d]{24}$/i.test(String(item.id)) &&
          typeof item.name === 'string' &&
          Number.isInteger(Number(item.qty)) &&
          Number(item.qty) > 0
        );
      }
    }
  } catch (e) {
    console.error('Error parsing cart from localStorage:', e);
  }
  return [];
}

const CartContext = createContext();

export function CartProvider({ children }) {
  const [items, setItems] = useState(getInitialCart);

  // Sync to localStorage whenever items change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Error saving cart to localStorage:', e);
    }
  }, [items]);

  const addItem = med => {
    if (!med) return;
    setItems(prev => {
      const addQty = Number(med.qty) > 0 ? Number(med.qty) : 1;
      const price = Number(med.unitPrice || med.sellingPrice || med.price || 0);

      // Check whether medicine already exists in cart (by id or exact name match)
      const medicineId = med._id || med.id;
      const existingIndex = prev.findIndex(i =>
        medicineId
          ? String(i.id) === String(medicineId)
          : i.name && med.name && i.name.toLowerCase().trim() === med.name.toLowerCase().trim()
      );

      let nextItems;
      if (existingIndex > -1) {
        // Increment quantity of existing medicine item
        nextItems = prev.map((item, idx) => {
          if (idx === existingIndex) {
            return {
              ...item,
              price: price || item.price,
              stock: med.stock !== undefined ? Number(med.stock) : item.stock,
              gstRate: Number(med.gstRate) || 0,
              isExpired: med.isExpired === true,
              qty: (Number(item.qty) || 1) + addQty
            };
          }
          return item;
        });
      } else {
        // Add newly selected medicine as a new row
        const newItem = {
          id: medicineId || Date.now(),
          name: med.name,
          price: price,
          stock: med.stock !== undefined ? Number(med.stock) : 100,
          gstRate: Number(med.gstRate) || 0,
          isExpired: med.isExpired === true,
          qty: addQty
        };
        nextItems = [...prev, newItem];
      }

      // Synchronously write to localStorage to prevent race conditions
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
      } catch (e) {
        console.error('Error syncing cart in addItem:', e);
      }

      return nextItems;
    });
  };

  const updateQty = (id, newQty) => {
    setItems(prev => {
      const qty = Number(newQty);
      let nextItems;
      if (qty <= 0) {
        nextItems = prev.filter(i => String(i.id) !== String(id));
      } else {
        nextItems = prev.map(i => (String(i.id) === String(id) ? { ...i, qty } : i));
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
      } catch (e) {
        console.error('Error syncing cart in updateQty:', e);
      }
      return nextItems;
    });
  };

  const removeItem = id => {
    setItems(prev => {
      const nextItems = prev.filter(i => String(i.id) !== String(id));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
      } catch (e) {
        console.error('Error syncing cart in removeItem:', e);
      }
      return nextItems;
    });
  };

  const clearCart = () => {
    setItems([]);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    } catch (e) {
      console.error('Error clearing cart in localStorage:', e);
    }
  };

  const total = items.reduce(
    (sum, i) => sum + (Number(i.price) || 0) * (Number(i.qty) || 1),
    0
  );
  const estimatedTax = items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1) * (Number(item.gstRate) || 0) / 100,
    0
  );

  const totalCount = items.reduce(
    (sum, i) => sum + (Number(i.qty) || 1),
    0
  );

  return (
    <CartContext.Provider value={{ items, addItem, updateQty, removeItem, clearCart, total, estimatedTax, estimatedTotal: total + estimatedTax, totalCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
