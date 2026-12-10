import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { orderFromApi } from '../services/domain';
import { useRole } from './RoleContext';

const OrderContext = createContext();

export function OrderProvider({ children }) {
  const { token } = useRole();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!token) {
      setOrders([]);
      setLoading(false);
      setError('');
      return () => { active = false; };
    }

    setLoading(true);
    setError('');
    apiRequest('orders')
      .then(result => {
        if (active) setOrders((result.orders || []).map(orderFromApi));
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [token]);

  const placeOrder = async items => {
    const result = await apiRequest('orders', {
      method: 'POST',
      body: {
        items: items.map(item => ({ medicineId: item.id, qty: Number(item.qty) }))
      }
    });
    const order = orderFromApi(result.order);
    setOrders(previous => [order, ...previous.filter(existing => existing.mongoId !== order.mongoId)]);
    setError('');
    return order;
  };

  return (
    <OrderContext.Provider value={{ orders, loading, error, placeOrder }}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  return useContext(OrderContext);
}

