import React from 'react';
import { Package, Calendar, Clock, CheckCircle, Truck } from 'lucide-react';
import { useOrders } from '../../contexts/OrderContext';

function getStatusBadge(status) {
  if (status === 'Delivered') {
    return (
      <span className="badge-delivered" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <CheckCircle size={12} /> Delivered
      </span>
    );
  }
  if (status === 'Dispatched') {
    return (
      <span className="badge-shipped" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <Truck size={12} /> In Transit
      </span>
    );
  }
  if (status === 'Cancelled') {
    return <span className="badge-outstock">Cancelled</span>;
  }
  if (status === 'Approved') {
    return <span className="badge-instock">Approved</span>;
  }
  return (
    <span className="badge-pending" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <Clock size={12} /> Order Placed
    </span>
  );
}

function MyOrders() {
  const { orders, loading, error } = useOrders();

  return (
    <div>
      <div className="pf-page-title">My Orders</div>
      <div className="pf-page-sub">Track real-time shipment status, dispatch progress, and delivery estimates.</div>

      {error && <div className="alert alert-danger mt-3" role="alert">{error}</div>}
      {loading && <div className="pf-card mt-3 text-center">Loading orders…</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
        {!loading && orders.map(order => (
          <div key={order.id} className="pf-card" style={{ marginBottom: 0, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f0f0f0', paddingBottom: 10, marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: '#e3f2fd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Package size={18} color="#1976d2" />
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: '#0d3b66', fontSize: '0.95rem' }}>{order.id}</div>
                  <div style={{ fontSize: '0.78rem', color: '#777', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={12} /> Placed on {order.date}
                  </div>
                </div>
              </div>
              <div>{getStatusBadge(order.status)}</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#333' }}>
                  {order.medicine}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#666', marginTop: 2 }}>
                  Total Units: <strong>{order.qty}</strong> · Standard Bulk Packaging
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: '#777' }}>Total Bill</div>
                <div style={{ fontWeight: 700, fontSize: '1.2rem', color: '#1976d2' }}>
                  ₹{order.total}
                </div>
              </div>
            </div>
          </div>
        ))}

        {!loading && orders.length === 0 && !error && (
          <div className="pf-card" style={{ textAlign: 'center', color: '#888', padding: '40px 20px' }}>
            No orders found. Place your first wholesale order from Browse Medicines!
          </div>
        )}
      </div>
    </div>
  );
}

export default MyOrders;
