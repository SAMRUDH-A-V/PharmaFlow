import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Printer, CheckCircle, ArrowLeft } from 'lucide-react';
import { Row, Col } from 'react-bootstrap';
import { apiRequest } from '../../services/api';
import { medicineFromApi } from '../../services/domain';

function saleView(sale) {
  const items = (sale.items || []).map(item => ({
    id: item.medicineId,
    name: item.name,
    price: Number(item.unitPrice) || 0,
    qty: Number(item.qty) || 0,
    gstRate: Number(item.gstRate) || 0
  }));
  return {
    ...sale,
    id: sale._id,
    billNo: sale.invoiceNo,
    customer: sale.customerName || 'Walk-in Retailer',
    medicine: items.map(item => `${item.name} (${item.qty}x)`).join(', '),
    qty: items.reduce((total, item) => total + item.qty, 0),
    total: Number(sale.grandTotal) || 0,
    date: sale.saleDate,
    items
  };
}

function Sales() {
  const [transactions, setTransactions] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [retailers, setRetailers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [cartItems, setCartItems] = useState([]);
  const [codeLookup, setCodeLookup] = useState('');
  const [lookupStatus, setLookupStatus] = useState('');
  const [selectedMedId, setSelectedMedId] = useState('');
  const [qty, setQty] = useState(1);
  const [discount, setDiscount] = useState(0);
  const [customerName, setCustomerName] = useState('');
  const [retailerId, setRetailerId] = useState('');
  const [lastBill, setLastBill] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('medicines'), apiRequest('sales'), apiRequest('retailers')])
      .then(([medicineResult, saleResult, retailerResult]) => {
        if (!active) return;
        setMedicines((medicineResult.medicines || []).map(medicineFromApi));
        setTransactions((saleResult.sales || []).map(saleView));
        setRetailers(retailerResult.retailers || []);
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load billing data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const selectedMed = medicines.find(medicine => String(medicine.id) === String(selectedMedId));
  const lookupMedicine = value => {
    const code = value.trim().toLowerCase();
    if (!code) {
      setLookupStatus('');
      return;
    }
    const matches = medicines.filter(medicine =>
      String(medicine.barcode || '').toLowerCase() === code
      || String(medicine.batchNumber || '').toLowerCase() === code
    );
    const match = matches.find(medicine => !medicine.isExpired && medicine.stock > 0) || matches[0];
    if (!match) {
      setSelectedMedId('');
      setLookupStatus('No matching batch or barcode found.');
      return;
    }
    setSelectedMedId(String(match.id));
    setLookupStatus(`${match.name} · Batch ${match.batchNumber}${match.isExpired || match.stock <= 0 ? ' (unavailable)' : ' selected'}`);
  };
  const subtotal = useMemo(() => cartItems.reduce((sum, item) => sum + item.price * item.qty, 0), [cartItems]);
  const discountAmount = subtotal * Number(discount || 0) / 100;
  const estimatedTax = cartItems.reduce((sum, item) =>
    sum + item.price * item.qty * (1 - Number(discount || 0) / 100) * item.gstRate / 100, 0
  );
  const estimatedTotal = subtotal - discountAmount + estimatedTax;

  const addToCart = () => {
    if (!selectedMed || selectedMed.isExpired || selectedMed.stock <= 0) return;
    const quantity = Math.max(1, Number(qty) || 1);
    setCartItems(previous => {
      const existing = previous.find(item => item.id === selectedMed.id);
      if (existing) {
        return previous.map(item => item.id === selectedMed.id ? { ...item, qty: item.qty + quantity } : item);
      }
      return [...previous, {
        id: selectedMed.id,
        name: selectedMed.name,
        price: selectedMed.unitPrice,
        qty: quantity,
        stock: selectedMed.stock,
        gstRate: Number(selectedMed.gstRate) || 0
      }];
    });
    setSelectedMedId('');
    setCodeLookup('');
    setLookupStatus('');
    setQty(1);
    setError('');
  };

  const removeFromCart = id => setCartItems(previous => previous.filter(item => item.id !== id));

  const updateCartQty = (id, value) => {
    const nextQty = Number(value);
    if (!Number.isInteger(nextQty) || nextQty < 1) return;
    setCartItems(previous => previous.map(item => item.id === id ? { ...item, qty: nextQty } : item));
  };

  const handleGenerateBill = async () => {
    if (cartItems.length === 0) {
      setError('Add at least one medicine to the bill.');
      return;
    }
    if (cartItems.some(item => item.qty > item.stock)) {
      setError('One or more requested quantities exceed the displayed stock. Refresh inventory and retry.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const result = await apiRequest('sales', {
        method: 'POST',
        body: {
          customerName: customerName.trim() || undefined,
          retailerId: retailerId || undefined,
          discount: Number(discount) || 0,
          items: cartItems.map(item => ({ medicineId: item.id, qty: item.qty }))
        }
      });
      const bill = saleView(result.sale);
      setLastBill(bill);
      setTransactions(previous => [bill, ...previous]);
      setMedicines(previous => previous.map(medicine => {
        const soldItem = bill.items.find(item => String(item.id) === String(medicine.id));
        return soldItem ? { ...medicine, stock: medicine.stock - soldItem.qty, stockQty: medicine.stockQty - soldItem.qty } : medicine;
      }));
    } catch (requestError) {
      setError(requestError.message || 'Could not complete the sale.');
    } finally {
      setSubmitting(false);
    }
  };

  if (lastBill) {
    return (
      <div>
        <div className="d-flex justify-content-between align-items-center mb-3 pf-no-print">
          <button className="btn-pf-outline" onClick={() => { setCartItems([]); setLastBill(null); setDiscount(0); }}>
            <ArrowLeft size={16} /> Create Another Bill
          </button>
          <button className="btn-pf-primary" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
        </div>
        <div className="pf-card pf-print-document" style={{ maxWidth: 620, margin: '0 auto', padding: 28 }}>
          <div className="text-center border-bottom pb-3 mb-3">
            <div className="d-inline-flex align-items-center gap-2 text-success fw-semibold mb-2"><CheckCircle size={18} /> Sale recorded</div>
            <h4 className="fw-bold" style={{ color: '#0d3b66' }}>PharmaFlow Wholesale</h4>
            <div className="text-muted small">Tax invoice / cash receipt</div>
          </div>
          <div className="d-flex justify-content-between small mb-3">
            <div><div><strong>Invoice:</strong> {lastBill.billNo}</div><div><strong>Customer:</strong> {lastBill.customer}</div></div>
            <div className="text-end"><div><strong>Date:</strong> {new Date(lastBill.date).toLocaleString()}</div></div>
          </div>
          <table className="pf-table mb-3">
            <thead><tr><th>Item</th><th>Rate</th><th>Qty</th><th className="text-end">Amount</th></tr></thead>
            <tbody>{lastBill.items.map(item => (
              <tr key={item.id}><td>{item.name}</td><td>₹{item.price}</td><td>{item.qty}</td><td className="text-end">₹{(item.price * item.qty).toFixed(2)}</td></tr>
            ))}</tbody>
          </table>
          <div className="border-top pt-3">
            <div className="d-flex justify-content-between mb-2"><span>Subtotal</span><strong>₹{Number(lastBill.subtotal).toFixed(2)}</strong></div>
            {lastBill.discount > 0 && <div className="d-flex justify-content-between mb-2 text-success"><span>Discount ({lastBill.discount}%)</span><span>-₹{(lastBill.subtotal * lastBill.discount / 100).toFixed(2)}</span></div>}
            <div className="d-flex justify-content-between mb-2"><span>GST</span><span>₹{Number(lastBill.taxAmount).toFixed(2)}</span></div>
            <div className="d-flex justify-content-between border-top pt-2 fw-bold fs-5"><span>Total</span><span>₹{Number(lastBill.grandTotal).toFixed(2)}</span></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="pf-page-title">Sales &amp; Billing</div>
      <div className="pf-page-sub">Create invoices using current inventory prices, tax rates, and server-validated stock.</div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && <div className="pf-card text-center">Loading billing data…</div>}
      <Row className="g-3">
        <Col xs={12} lg={7}>
          <div className="pf-card">
            <div className="pf-card-title">Add Items to Invoice</div>
            <div className="mb-3">
              <label className="form-label">Retailer account (optional)</label>
              <select className="form-select" value={retailerId} onChange={event => {
                const retailer = retailers.find(item => item._id === event.target.value);
                setRetailerId(event.target.value);
                if (retailer) setCustomerName(retailer.name || retailer.contact || '');
                if (!event.target.value) setCustomerName('');
              }}>
                <option value="">Walk-in / other customer</option>
                {retailers.map(retailer => <option key={retailer._id} value={retailer._id}>{retailer.name || retailer.contact}</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label">Customer name</label>
              <input className="form-control" value={customerName} onChange={event => setCustomerName(event.target.value)} placeholder="Walk-in Retailer" />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="sale-code-lookup">Scan or enter barcode / batch number</label>
              <div className="d-flex gap-2">
                <input
                  id="sale-code-lookup"
                  className="form-control"
                  value={codeLookup}
                  onChange={event => {
                    setCodeLookup(event.target.value);
                    lookupMedicine(event.target.value);
                  }}
                  onKeyDown={event => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      lookupMedicine(codeLookup);
                    }
                  }}
                  placeholder="Scanner input or type a code"
                  autoComplete="off"
                />
                <button type="button" className="btn-pf-outline" onClick={() => lookupMedicine(codeLookup)}>Find</button>
              </div>
              {lookupStatus && <div className={`small mt-1 ${lookupStatus.startsWith('No matching') ? 'text-danger' : 'text-success'}`} role="status">{lookupStatus}</div>}
            </div>
            <div className="d-flex gap-2 mb-3">
              <select className="form-select" value={selectedMedId} onChange={event => {
                setSelectedMedId(event.target.value);
                setLookupStatus('');
              }}>
                <option value="">Choose available medicine</option>
                {medicines.map(medicine => (
                  <option key={medicine.id} value={medicine.id} disabled={medicine.isExpired || medicine.stock <= 0}>
                    {medicine.name} · Batch {medicine.batchNumber} · ₹{medicine.unitPrice} · Stock {medicine.stock}{medicine.isExpired ? ' · Expired' : ''}
                  </option>
                ))}
              </select>
              <input type="number" min="1" step="1" value={qty} onChange={event => setQty(event.target.value)} className="form-control" style={{ width: 90 }} />
              <button className="btn-pf-primary" onClick={addToCart} disabled={!selectedMed || selectedMed.isExpired || selectedMed.stock <= 0}><Plus size={15} /> Add</button>
            </div>
            <div className="table-responsive">
              <table className="pf-table">
                <thead><tr><th>Medicine</th><th>Rate</th><th>GST</th><th>Qty</th><th>Total</th><th /></tr></thead>
                <tbody>
                  {cartItems.map(item => (
                    <tr key={item.id}>
                      <td>{item.name}</td><td>₹{item.price}</td><td>{item.gstRate}%</td>
                      <td><input type="number" min="1" max={item.stock} value={item.qty} onChange={event => updateCartQty(item.id, event.target.value)} style={{ width: 70 }} /></td>
                      <td>₹{(item.price * item.qty).toFixed(2)}</td>
                      <td><button className="btn-icon delete" title="Remove" onClick={() => removeFromCart(item.id)}><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                  {cartItems.length === 0 && <tr><td colSpan={6} className="text-center text-muted py-4">Add an item to start an invoice.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="d-flex align-items-end gap-3 mt-3">
              <div><label className="form-label">Discount (%)</label><input type="number" min="0" max="100" step="0.01" value={discount} onChange={event => setDiscount(event.target.value)} className="form-control" style={{ width: 120 }} /></div>
              <div className="small text-muted">Tax is computed from each medicine’s saved GST rate.</div>
            </div>
          </div>
        </Col>
        <Col xs={12} lg={5}>
          <div className="pf-card">
            <div className="pf-card-title">Bill Summary</div>
            <div className="d-flex justify-content-between mb-2"><span>Subtotal</span><strong>₹{subtotal.toFixed(2)}</strong></div>
            <div className="d-flex justify-content-between mb-2"><span>Discount</span><span>-₹{discountAmount.toFixed(2)}</span></div>
            <div className="d-flex justify-content-between mb-2"><span>Estimated GST</span><span>₹{estimatedTax.toFixed(2)}</span></div>
            <hr />
            <div className="d-flex justify-content-between fw-bold fs-5"><span>Estimated total</span><span>₹{estimatedTotal.toFixed(2)}</span></div>
            <div className="small text-muted mt-2">Final prices and tax are calculated and validated by the server.</div>
            <button className="btn-pf-primary w-100 mt-3" onClick={handleGenerateBill} disabled={submitting || cartItems.length === 0}>{submitting ? 'Recording sale…' : 'Generate & Settle Bill →'}</button>
          </div>
          <div className="pf-card mt-3">
            <div className="pf-card-title">Recent Invoices</div>
            {transactions.slice(0, 5).map(transaction => (
              <div key={transaction.id} className="d-flex justify-content-between border-bottom py-2 small">
                <div><div className="fw-semibold">{transaction.customer}</div><div className="text-muted">{transaction.billNo} · {new Date(transaction.date).toLocaleDateString()}</div></div>
                <strong className="text-primary">₹{transaction.total.toLocaleString()}</strong>
              </div>
            ))}
            {!loading && transactions.length === 0 && <div className="text-muted text-center py-3">No sales recorded yet.</div>}
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default Sales;
