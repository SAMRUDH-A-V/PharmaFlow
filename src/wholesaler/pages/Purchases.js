import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Modal, Form, Button, Row, Col } from 'react-bootstrap';
import { apiRequest } from '../../services/api';
import { medicineFromApi } from '../../services/domain';

function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    supplierId: '',
    invoiceNo: '',
    medicineId: '',
    batchNumber: '',
    qty: '',
    unitCost: '',
    expiryDate: '',
    purchaseDate: today
  });

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('purchases'), apiRequest('medicines'), apiRequest('suppliers')])
      .then(([purchaseResult, medicineResult, supplierResult]) => {
        if (!active) return;
        setPurchases(purchaseResult.purchases || []);
        setMedicines((medicineResult.medicines || []).map(medicineFromApi));
        setSuppliers(supplierResult.suppliers || []);
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load purchase data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const totalCost = useMemo(() => purchases.reduce((sum, purchase) => sum + Number(purchase.totalAmount || 0), 0), [purchases]);
  const totalUnits = purchase => (purchase.items || []).reduce((sum, item) => sum + Number(item.qty || 0), 0);

  const openNewPurchase = () => {
    setForm({
      supplierId: '',
      invoiceNo: '',
      medicineId: '',
      batchNumber: '',
      qty: '',
      unitCost: '',
      expiryDate: '',
      purchaseDate: today
    });
    setError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.supplierId || !form.medicineId || !form.batchNumber || !form.qty || form.unitCost === '' || !form.expiryDate) {
      setError('Supplier, medicine, batch, quantity, unit cost, and expiry date are required.');
      return;
    }
    setSaving(true);
    try {
      const result = await apiRequest('purchases', {
        method: 'POST',
        body: {
          supplierId: form.supplierId,
          invoiceNo: form.invoiceNo.trim() || `PUR-${Date.now()}`,
          purchaseDate: form.purchaseDate,
          items: [{
            medicineId: form.medicineId,
            batchNumber: form.batchNumber.trim(),
            qty: Number(form.qty),
            unitCost: Number(form.unitCost),
            expiryDate: form.expiryDate
          }]
        }
      });
      const refreshed = await apiRequest('purchases');
      setPurchases(refreshed.purchases || [result.purchase, ...purchases]);
      setError('');
      setShowModal(false);
    } catch (requestError) {
      setError(requestError.message || 'Could not record purchase.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div className="pf-page-title">Purchases</div>
          <div className="pf-page-sub">Record received inventory purchases; accepted items update batch stock in MongoDB.</div>
        </div>
        <button className="btn-pf-primary" onClick={openNewPurchase}><Plus size={16} /> New Purchase</button>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <Row className="g-3 mb-4">
        <Col xs={6} md={4}><div className="stat-card"><div className="label">Purchase Records</div><div className="value">{purchases.length}</div></div></Col>
        <Col xs={6} md={4}><div className="stat-card"><div className="label">Total Spend</div><div className="value" style={{ color: '#1976d2' }}>₹{totalCost.toLocaleString()}</div></div></Col>
        <Col xs={6} md={4}><div className="stat-card"><div className="label">Units Received</div><div className="value" style={{ color: '#2e7d32' }}>{purchases.reduce((sum, purchase) => sum + totalUnits(purchase), 0)}</div></div></Col>
      </Row>

      <div className="pf-card">
        <div className="pf-card-title">Purchase History</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="pf-table">
            <thead><tr><th>Invoice</th><th>Supplier</th><th>Medicine / Batch</th><th>Quantity</th><th>Total Cost</th><th>Date</th></tr></thead>
            <tbody>
              {!loading && purchases.map(purchase => (
                <tr key={purchase._id}>
                  <td style={{ fontWeight: 600 }}>{purchase.invoiceNo}</td>
                  <td>{purchase.supplierId && purchase.supplierId.name ? purchase.supplierId.name : '—'}</td>
                  <td>{(purchase.items || []).map(item => `${item.medicineId && item.medicineId.name ? item.medicineId.name : 'Medicine'} (${item.batchNumber})`).join(', ')}</td>
                  <td>{totalUnits(purchase)} units</td>
                  <td style={{ fontWeight: 600, color: '#1976d2' }}>₹{Number(purchase.totalAmount || 0).toLocaleString()}</td>
                  <td>{purchase.purchaseDate ? new Date(purchase.purchaseDate).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              {loading && <tr><td colSpan={6} className="text-center text-muted py-4">Loading purchases…</td></tr>}
              {!loading && purchases.length === 0 && <tr><td colSpan={6} className="text-center text-muted py-4">No purchases recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton><Modal.Title style={{ fontSize: '1.1rem', fontWeight: 600 }}>Record Received Purchase</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3">
            <Form.Label>Supplier *</Form.Label>
            <Form.Select value={form.supplierId} onChange={event => setForm(current => ({ ...current, supplierId: event.target.value }))}>
              <option value="">Choose supplier</option>
              {suppliers.map(supplier => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
            </Form.Select>
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Medicine *</Form.Label>
            <Form.Select value={form.medicineId} onChange={event => {
              const medicine = medicines.find(item => item.id === event.target.value);
              setForm(current => ({
                ...current,
                medicineId: event.target.value,
                supplierId: current.supplierId || (medicine && medicine.supplierId && medicine.supplierId._id) || '',
                batchNumber: medicine ? medicine.batchNumber : ''
              }));
            }}>
              <option value="">Choose medicine</option>
              {medicines.map(medicine => <option key={medicine.id} value={medicine.id}>{medicine.name} · Batch {medicine.batchNumber}</option>)}
            </Form.Select>
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Invoice number</Form.Label>
            <Form.Control value={form.invoiceNo} onChange={event => setForm(current => ({ ...current, invoiceNo: event.target.value }))} placeholder="Generated if left blank" />
          </Form.Group>
          <Row>
            <Col sm={6}><Form.Group className="mb-3"><Form.Label>Batch number *</Form.Label><Form.Control value={form.batchNumber} onChange={event => setForm(current => ({ ...current, batchNumber: event.target.value }))} required /></Form.Group></Col>
            <Col sm={6}><Form.Group className="mb-3"><Form.Label>Expiry date *</Form.Label><Form.Control type="date" value={form.expiryDate} onChange={event => setForm(current => ({ ...current, expiryDate: event.target.value }))} required /></Form.Group></Col>
            <Col sm={6}><Form.Group className="mb-3"><Form.Label>Quantity *</Form.Label><Form.Control type="number" min="1" step="1" value={form.qty} onChange={event => setForm(current => ({ ...current, qty: event.target.value }))} required /></Form.Group></Col>
            <Col sm={6}><Form.Group className="mb-3"><Form.Label>Unit cost (₹) *</Form.Label><Form.Control type="number" min="0" step="0.01" value={form.unitCost} onChange={event => setForm(current => ({ ...current, unitCost: event.target.value }))} required /></Form.Group></Col>
            <Col sm={6}><Form.Group className="mb-3"><Form.Label>Purchase date</Form.Label><Form.Control type="date" value={form.purchaseDate} onChange={event => setForm(current => ({ ...current, purchaseDate: event.target.value }))} /></Form.Group></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
          <Button style={{ background: '#1976d2', border: 'none' }} onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save Purchase'}</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default Purchases;
