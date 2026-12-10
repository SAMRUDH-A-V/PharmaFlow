import React, { useState } from 'react';
import { Trash2, Minus, Plus, ShoppingBag, ArrowLeft, CheckCircle } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useOrders } from '../../contexts/OrderContext';
import { useNavigate } from 'react-router-dom';

function Cart() {
  const { items, updateQty, removeItem, clearCart, total, estimatedTax, estimatedTotal } = useCart();
  const { placeOrder, error: ordersError } = useOrders();
  const [placed, setPlaced] = useState(false);
  const [lastPlacedOrder, setLastPlacedOrder] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handlePlaceOrder = async () => {
    if (items.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const newOrder = await placeOrder(items);
      setLastPlacedOrder(newOrder);
      clearCart();
      setPlaced(true);
    } catch (requestError) {
      setError(requestError.message || 'Could not place your order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (placed && lastPlacedOrder) {
    return (
      <div style={{ textAlign: 'center', paddingTop: 40, maxWidth: 500, margin: '0 auto' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#e8f5e9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <CheckCircle size={36} color="#2e7d32" />
        </div>
        <h4 style={{ color: '#0d3b66', fontWeight: 700 }}>Order Placed Successfully!</h4>
        <p style={{ color: '#666', fontSize: '0.9rem' }}>
          Your wholesale order <strong>{lastPlacedOrder.id}</strong> has been received and is being prepared for dispatch.
        </p>
        <div className="pf-card" style={{ textAlign: 'left', margin: '20px 0', padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.85rem' }}>
            <span>Order Reference:</span>
            <strong>{lastPlacedOrder.id}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.85rem' }}>
            <span>Total Amount:</span>
            <strong style={{ color: '#1976d2' }}>₹{lastPlacedOrder.total}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
            <span>Status:</span>
            <span className="badge-pending">Pending Approval</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button className="btn-pf-primary" onClick={() => { setPlaced(false); navigate('/retailer/browse'); }}>
            Continue Ordering
          </button>
          <button className="btn-pf-outline" onClick={() => { setPlaced(false); navigate('/retailer/orders'); }}>
            View My Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div className="pf-page-title">Shopping Cart</div>
          <div className="pf-page-sub">Review items, adjust quantities, and submit your wholesale medicine order.</div>
        </div>
        <button className="btn-pf-outline" onClick={() => navigate('/retailer/browse')}>
          <ArrowLeft size={15} /> Back to Catalog
        </button>
      </div>

      {items.length === 0 ? (
        <div className="pf-card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <ShoppingBag size={48} style={{ opacity: 0.25, marginBottom: 12, color: '#0d3b66' }} />
          <h5 style={{ fontWeight: 600, color: '#0d3b66' }}>Your cart is empty</h5>
          <p style={{ color: '#777', fontSize: '0.88rem', maxWidth: 360, margin: '8px auto 20px' }}>
            You haven't added any medicines yet. Browse our inventory to find quality pharmaceutical products.
          </p>
          <button className="btn-pf-primary" onClick={() => navigate('/retailer/browse')}>
            Browse Medicines Now
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          {(error || ordersError) && <div className="alert alert-danger w-100" role="alert">{error || ordersError}</div>}
          {/* Cart Table */}
          <div className="pf-card" style={{ flex: 1, minWidth: 320 }}>
            <div className="section-header" style={{ marginBottom: 12 }}>
              <span className="pf-card-title" style={{ marginBottom: 0 }}>Order Items ({items.length})</span>
              <button
                className="btn-icon delete"
                onClick={clearCart}
                style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}
                title="Clear all items"
              >
                <Trash2 size={13} /> Clear Cart
              </button>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="pf-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Medicine Details</th>
                    <th>Unit Price</th>
                    <th>Quantity</th>
                    <th>Subtotal</th>
                    <th style={{ textAlign: 'center' }}>Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <tr key={item.id || i}>
                      <td style={{ color: '#888' }}>{i + 1}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0d3b66' }}>{item.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#888' }}>Wholesale Batch Verified</div>
                      </td>
                      <td>₹{item.price}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button
                            className="btn-icon"
                            onClick={() => updateQty(item.id, Number(item.qty) - 1)}
                            style={{ background: '#f0f0f0', borderRadius: 4, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span style={{ fontWeight: 600, minWidth: 26, textAlign: 'center', fontSize: '0.9rem' }}>
                            {item.qty}
                          </span>
                          <button
                            className="btn-icon"
                            onClick={() => updateQty(item.id, Number(item.qty) + 1)}
                            style={{ background: '#f0f0f0', borderRadius: 4, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </td>
                      <td style={{ fontWeight: 700, color: '#1976d2' }}>₹{Number(item.price) * Number(item.qty)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="btn-icon delete"
                          onClick={() => removeItem(item.id)}
                          title="Remove item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Checkout Summary Card */}
          <div style={{ width: 280, flexShrink: 0 }}>
            <div className="pf-card" style={{ position: 'sticky', top: 75 }}>
              <div className="pf-card-title">Order Summary</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#555' }}>Estimated subtotal:</span>
                  <span style={{ fontWeight: 600 }}>₹{total}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2e7d32' }}>
                  <span>Delivery Charge:</span>
                  <span style={{ fontWeight: 600 }}>FREE</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#666' }}>
                  <span>Estimated GST:</span>
                  <span>₹{estimatedTax.toFixed(2)}</span>
                </div>
                <hr style={{ margin: '4px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.15rem', color: '#0d3b66' }}>
                  <span>Estimated total:</span>
                  <span style={{ color: '#1976d2' }}>₹{estimatedTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                className="btn-pf-primary w-100 mt-3"
                style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
                onClick={handlePlaceOrder}
                disabled={submitting}
              >
                {submitting ? 'Submitting order…' : 'Confirm & Place Order →'}
              </button>

              <div style={{ textAlign: 'center', fontSize: '0.75rem', color: '#888', marginTop: 12 }}>
                Prices and tax are validated again from live inventory when you place the order.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Cart;
