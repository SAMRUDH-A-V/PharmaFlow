import React, { useEffect, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import { ShoppingCart, Package, CheckCircle, ArrowRight } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useOrders } from '../../contexts/OrderContext';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import { medicineFromApi } from '../../services/domain';

const CATEGORIES = [
  { name: 'Analgesic', icon: '💊', color: '#e3f2fd' },
  { name: 'Antibiotic', icon: '🧬', color: '#e8f5e9' },
  { name: 'Antihistamine', icon: '🤧', color: '#fff3e0' },
  { name: 'Supplement', icon: '⭐', color: '#f3e5f5' },
];

function RetailerDashboard() {
  const { items, addItem, total } = useCart();
  const { orders, loading: ordersLoading, error: ordersError } = useOrders();
  const [medicines, setMedicines] = useState([]);
  const [loadingMedicines, setLoadingMedicines] = useState(true);
  const [medicineError, setMedicineError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    apiRequest('medicines')
      .then(result => {
        if (active) setMedicines((result.medicines || []).map(medicineFromApi));
      })
      .catch(error => {
        if (active) setMedicineError(error.message || 'Could not load catalog data.');
      })
      .finally(() => {
        if (active) setLoadingMedicines(false);
      });
    return () => { active = false; };
  }, []);

  const lastOrder = orders[0];

  return (
    <div>
      {/* Welcome Banner */}
      <div className="pf-card" style={{ background: '#0d3b66', color: '#fff', marginBottom: 20 }}>
        <Row className="align-items-center">
          <Col md={8}>
            <h4 style={{ fontWeight: 700, margin: 0 }}>Welcome, Retail Pharmacy!</h4>
            <p style={{ margin: '4px 0 0', opacity: 0.85, fontSize: '0.88rem' }}>
              Browse wholesale medicine catalogs, track your store purchase orders, and manage stock replenishment.
            </p>
          </Col>
          <Col md={4} className="text-md-end mt-2 mt-md-0">
            <span style={{ background: 'rgba(255,255,255,0.15)', padding: '5px 14px', borderRadius: 20, fontSize: '0.82rem' }}>
              Wholesale Portal v2.0
            </span>
          </Col>
        </Row>
      </div>

      <Row className="g-3">
        {/* Left Column: Stats + Categories + Available Products */}
        <Col xs={12} lg={8}>
          {/* Quick Stats */}
          <Row className="g-3 mb-3">
            <Col xs={4}>
              <div className="stat-card">
                <div className="label">Total Orders</div>
                <div className="value" style={{ fontSize: '1.5rem', color: '#0d3b66' }}>{orders.length}</div>
                <div className="trend" style={{ color: '#2e7d32' }}>Active account</div>
              </div>
            </Col>
            <Col xs={4}>
              <div className="stat-card">
                <div className="label">Last Order</div>
                <div className="value" style={{ fontSize: '1.5rem', color: '#1976d2' }}>₹{lastOrder ? lastOrder.total : 0}</div>
                <div className="trend" style={{ color: '#666' }}>{lastOrder ? lastOrder.date : 'None'}</div>
              </div>
            </Col>
            <Col xs={4}>
              <div className="stat-card">
                <div className="label">Wholesale Items</div>
                <div className="value" style={{ fontSize: '1.5rem', color: '#2e7d32' }}>{medicines.length}</div>
                <div className="trend" style={{ color: '#2e7d32' }}>Ready to dispatch</div>
              </div>
            </Col>
          </Row>

          {/* Browse by Category */}
          <div className="pf-card">
            <div className="section-header" style={{ marginBottom: 12 }}>
              <span className="pf-card-title" style={{ marginBottom: 0 }}>Browse by Therapeutic Category</span>
              <span
                style={{ fontSize: '0.8rem', color: '#1976d2', cursor: 'pointer', fontWeight: 600 }}
                onClick={() => navigate('/retailer/browse')}
              >
                View Full Catalog →
              </span>
            </div>
            <Row className="g-2">
              {CATEGORIES.map(c => (
                <Col xs={6} sm={3} key={c.name}>
                  <div
                    onClick={() => navigate('/retailer/browse')}
                    style={{
                      background: c.color,
                      borderRadius: 10,
                      padding: '16px 10px',
                      cursor: 'pointer',
                      textAlign: 'center',
                      border: '1px solid rgba(0,0,0,0.05)',
                      transition: 'transform 0.1s'
                    }}
                  >
                    <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>{c.icon}</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#333' }}>{c.name}</div>
                  </div>
                </Col>
              ))}
            </Row>
          </div>

          {/* Popular Medicines Quick Add */}
          <div className="pf-card">
            <div className="section-header" style={{ marginBottom: 12 }}>
              <span className="pf-card-title" style={{ marginBottom: 0 }}>Featured Medicines</span>
              <span
                style={{ fontSize: '0.8rem', color: '#1976d2', cursor: 'pointer', fontWeight: 600 }}
                onClick={() => navigate('/retailer/browse')}
              >
                Browse All ({medicines.length}) →
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {medicineError && <div className="alert alert-danger" role="alert">{medicineError}</div>}
              {loadingMedicines && <div className="text-center text-muted py-3">Loading catalog…</div>}
              {!loadingMedicines && medicines.slice(0, 4).map(m => (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 0',
                    borderBottom: '1px solid #f0f0f0'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#0d3b66' }}>{m.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#777' }}>
                      {m.category} · Batch: {m.batch} · Exp: {m.expiry}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: '#1976d2', fontSize: '0.95rem' }}>₹{m.sellingPrice || m.price}</div>
                      <div style={{ fontSize: '0.72rem', color: m.isExpired || m.stock <= 0 ? '#c62828' : '#2e7d32' }}>
                        {m.isExpired ? 'Expired / Unavailable' : `${m.stock} in stock`}
                      </div>
                    </div>
                    <button
                      className="btn-pf-primary"
                      style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                      onClick={() => addItem(m)}
                      disabled={m.isExpired || m.stock <= 0}
                    >
                      {m.isExpired || m.stock <= 0 ? 'Unavailable' : '+ Add'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 14, background: '#e8f5e9', borderRadius: 8, padding: '10px 14px', fontSize: '0.82rem', color: '#2e7d32', display: 'flex', gap: 8, alignItems: 'center' }}>
              <CheckCircle size={16} /> All medicines sourced directly from certified pharmaceutical manufacturers.
            </div>
          </div>
        </Col>

        {/* Right Column: Cart Summary & Recent Orders */}
        <Col xs={12} lg={4}>
          <div className="pf-card">
            <div className="section-header" style={{ marginBottom: 10 }}>
              <span className="pf-card-title" style={{ marginBottom: 0 }}>Shopping Cart</span>
              <span
                style={{ fontSize: '0.8rem', color: '#1976d2', cursor: 'pointer', fontWeight: 600 }}
                onClick={() => navigate('/retailer/cart')}
              >
                Go to Cart →
              </span>
            </div>

            {items.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#888', padding: '24px 0' }}>
                <ShoppingCart size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                <div style={{ fontSize: '0.85rem' }}>Your cart is currently empty.</div>
                <button
                  className="btn-pf-outline mt-2"
                  style={{ fontSize: '0.8rem', padding: '5px 12px' }}
                  onClick={() => navigate('/retailer/browse')}
                >
                  Browse Medicines
                </button>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 180, overflowY: 'auto' }}>
                  {items.map(i => (
                    <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '4px 0', borderBottom: '1px solid #f5f5f5' }}>
                      <span style={{ fontWeight: 500 }}>{i.name} × {i.qty}</span>
                      <span style={{ fontWeight: 600, color: '#1976d2' }}>₹{(Number(i.price) || 0) * (Number(i.qty) || 1)}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginTop: 12, paddingTop: 10, borderTop: '2px solid #eee', fontSize: '1rem', color: '#0d3b66' }}>
                  <span>Total Payable:</span>
                  <span>₹{total}</span>
                </div>
                <button
                  className="btn-pf-primary w-100 mt-3"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => navigate('/retailer/cart')}
                >
                  Proceed to Checkout <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="pf-card" style={{ marginTop: 0 }}>
            <div className="section-header" style={{ marginBottom: 10 }}>
              <span className="pf-card-title" style={{ marginBottom: 0 }}>Recent Orders</span>
              <span
                style={{ fontSize: '0.8rem', color: '#1976d2', cursor: 'pointer', fontWeight: 600 }}
                onClick={() => navigate('/retailer/orders')}
              >
                View All →
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ordersError && <div className="alert alert-danger" role="alert">{ordersError}</div>}
              {ordersLoading && <div className="text-muted text-center py-2">Loading orders…</div>}
              {!ordersLoading && orders.slice(0, 4).map(o => (
                <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f0f0f0', fontSize: '0.83rem' }}>
                  <div>
                    <div style={{ fontWeight: 600, color: '#0d3b66' }}>{o.id}</div>
                    <div style={{ color: '#777', fontSize: '0.75rem' }}>{o.medicine}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: '#1976d2' }}>₹{o.total}</div>
                    <span className={o.status === 'Delivered' ? 'badge-delivered' : o.status === 'Shipped' ? 'badge-shipped' : 'badge-pending'}>
                      {o.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default RetailerDashboard;
