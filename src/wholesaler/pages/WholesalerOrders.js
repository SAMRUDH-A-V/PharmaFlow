import React, { useEffect, useState } from 'react';
import { Alert, Badge, Button, Spinner, Table } from 'react-bootstrap';
import { apiRequest } from '../../services/api';

const nextOrderStatus = {
  Pending: { status: 'Approved', label: 'Approve order' },
  Approved: { status: 'Dispatched', label: 'Mark dispatched' },
  Dispatched: { status: 'Delivered', label: 'Mark delivered' }
};

function WholesalerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest('orders')
      .then(result => {
        if (active) setOrders(result.orders || []);
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load retailer orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const updateStatus = async order => {
    const transition = nextOrderStatus[order.status];
    if (!transition || !order._id) return;
    setUpdatingOrderId(order._id);
    setError('');
    try {
      const result = await apiRequest(`orders/${order._id}/status`, {
        method: 'PATCH',
        body: { status: transition.status }
      });
      setOrders(previous => previous.map(item =>
        item._id === order._id ? result.order : item
      ));
    } catch (requestError) {
      setError(requestError.message || 'Could not update the order status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div>
      <div className="pf-page-title">Retailer Orders</div>
      <div className="pf-page-sub">Review incoming orders and update fulfillment status.</div>

      {error && <Alert variant="danger" className="mt-3" role="alert">{error}</Alert>}

      <div className="pf-card mt-3">
        {loading ? (
          <div className="d-flex align-items-center gap-2 text-muted py-3" role="status">
            <Spinner animation="border" size="sm" />
            Loading orders…
          </div>
        ) : orders.length === 0 ? (
          <div className="text-muted py-3">No retailer orders yet.</div>
        ) : (
          <div className="table-responsive">
            <Table hover className="align-middle mb-0">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Retailer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => {
                  const retailer = order.retailerId && typeof order.retailerId === 'object'
                    ? (order.retailerId.businessName || order.retailerId.name || order.retailerId.email)
                    : 'Retailer';
                  const transition = nextOrderStatus[order.status];
                  return (
                    <tr key={order._id}>
                      <td>
                        <strong>{order.orderNumber}</strong>
                        <div className="small text-muted">
                          {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : ''}
                        </div>
                      </td>
                      <td>{retailer}</td>
                      <td>{(order.items || []).map(item => `${item.name} × ${item.qty}`).join(', ')}</td>
                      <td>₹{Number(order.totalAmount || 0).toFixed(2)}</td>
                      <td>
                        <Badge bg={order.status === 'Pending' ? 'warning' : order.status === 'Cancelled' ? 'danger' : order.status === 'Delivered' ? 'success' : 'primary'} text={order.status === 'Pending' ? 'dark' : undefined}>
                          {order.status}
                        </Badge>
                      </td>
                      <td>
                        {transition ? (
                          <Button
                            size="sm"
                            variant={order.status === 'Pending' ? 'primary' : 'outline-primary'}
                            disabled={updatingOrderId !== null}
                            onClick={() => updateStatus(order)}
                          >
                            {updatingOrderId === order._id
                              ? <Spinner animation="border" size="sm" />
                              : transition.label}
                          </Button>
                        ) : <span className="text-muted">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}

export default WholesalerOrders;
