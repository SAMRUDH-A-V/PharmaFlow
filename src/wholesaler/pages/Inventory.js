import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { Modal, Form, Button, Row, Col } from 'react-bootstrap';
import { apiRequest } from '../../services/api';
import { medicineFromApi } from '../../services/domain';

const CATEGORIES = ['All', 'Analgesic', 'Antibiotic', 'Antihistamine', 'Supplement', 'Gastric', 'Diabetic', 'Cardiac', 'Respiratory'];
const emptyForm = {
  name: '',
  genericName: '',
  category: 'Analgesic',
  batchNumber: '',
  barcode: '',
  manufacturer: '',
  expiryDate: '',
  unitPrice: '',
  mrp: '',
  stockQty: '',
  minStockLevel: '10',
  gstRate: '0',
  supplierId: ''
};

function getStockBadge(medicine) {
  if (medicine.stock <= 0) return <span className="badge-outstock">Out of Stock</span>;
  if (medicine.stock <= medicine.minStockLevel) return <span className="badge-lowstock">Low Stock</span>;
  return <span className="badge-instock">In Stock</span>;
}

function Inventory() {
  const [medicines, setMedicines] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('medicines'), apiRequest('suppliers')])
      .then(([medicineResult, supplierResult]) => {
        if (!active) return;
        setMedicines((medicineResult.medicines || []).map(medicineFromApi));
        setSuppliers(supplierResult.suppliers || []);
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load inventory.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = medicines.filter(m => {
    const term = search.trim().toLowerCase();
    const matchSearch = m.name.toLowerCase().includes(term)
      || m.batch.toLowerCase().includes(term)
      || m.barcode.toLowerCase().includes(term);
    const matchCat = catFilter === 'All' || m.category === catFilter;
    const matchStock = stockFilter === 'All'
      || (stockFilter === 'In Stock' && m.stock > m.minStockLevel)
      || (stockFilter === 'Low Stock' && m.stock <= m.minStockLevel && m.stock > 0)
      || (stockFilter === 'Out of Stock' && m.stock === 0);
    return matchSearch && matchCat && matchStock;
  });

  const openAdd = () => {
    setForm(emptyForm);
    setEditItem(null);
    setError('');
    setShowModal(true);
  };

  const openEdit = m => {
    setForm({
      name: m.name,
      genericName: m.genericName || '',
      category: m.category,
      batchNumber: m.batchNumber,
      barcode: m.barcode || '',
      manufacturer: m.manufacturer || '',
      expiryDate: m.expiry ? m.expiry.slice(0, 10) : '',
      unitPrice: String(m.unitPrice),
      mrp: String(m.mrp),
      stockQty: String(m.stock),
      minStockLevel: String(m.minStockLevel || 0),
      gstRate: String(m.gstRate || 0),
      supplierId: m.supplierId && m.supplierId._id ? m.supplierId._id : ''
    });
    setEditItem(m);
    setError('');
    setShowModal(true);
  };

  const handleDelete = async id => {
    if (window.confirm('Are you sure you want to delete this medicine?')) {
      try {
        await apiRequest(`medicines/${id}`, { method: 'DELETE' });
        setMedicines(prev => prev.filter(m => m.id !== id));
        setError('');
      } catch (requestError) {
        setError(requestError.message || 'Could not delete medicine.');
      }
    }
  };

  const handleSave = async () => {
    if (!form.name || !form.batchNumber || !form.expiryDate || form.unitPrice === '' || form.mrp === '') {
      setError('Medicine name, batch, expiry date, unit price, and MRP are required.');
      return;
    }
    const body = {
      ...form,
      supplierId: form.supplierId || null,
      stockQty: Number(form.stockQty) || 0,
      unitPrice: Number(form.unitPrice),
      mrp: Number(form.mrp),
      gstRate: Number(form.gstRate) || 0,
      minStockLevel: Number(form.minStockLevel) || 0
    };
    setSaving(true);
    try {
      await apiRequest(editItem ? `medicines/${editItem.id}` : 'medicines', {
        method: editItem ? 'PATCH' : 'POST',
        body
      });
      const refreshed = await apiRequest('medicines');
      setMedicines((refreshed.medicines || []).map(medicineFromApi));
      setError('');
      setShowModal(false);
    } catch (requestError) {
      setError(requestError.message || 'Could not save medicine.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div className="pf-page-title">Medicine Inventory</div>
          <div className="pf-page-sub">Manage your medicine stock, purchase prices and retail selling prices.</div>
        </div>
        <button className="btn-pf-primary" onClick={openAdd}>
          <Plus size={16} /> Add Medicine
        </button>
      </div>

      {/* Filters */}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div className="pf-card">
        <div className="search-row">
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
            <input
              style={{ paddingLeft: 32, border: '1px solid #e0e0e0', borderRadius: 8, padding: '8px 14px 8px 32px', width: '100%', fontSize: '0.87rem' }}
              placeholder="Search by name, batch, or barcode..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)} style={{ border: '1px solid #e0e0e0', borderRadius: 8, padding: '8px 14px', fontSize: '0.87rem' }}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
          </select>
          <select value={stockFilter} onChange={e => setStockFilter(e.target.value)} style={{ border: '1px solid #e0e0e0', borderRadius: 8, padding: '8px 14px', fontSize: '0.87rem' }}>
            {['All', 'In Stock', 'Low Stock', 'Out of Stock'].map(s => <option key={s} value={s}>{s === 'All' ? 'All Stock' : s}</option>)}
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="pf-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Medicine Name</th>
                <th>Category</th>
                <th>Batch / Barcode</th>
                <th>Expiry</th>
                <th>Purchase (₹)</th>
                <th>Selling (₹)</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!loading && filtered.map((m, i) => (
                <tr key={m.id}>
                  <td style={{ color: '#888' }}>{i + 1}</td>
                  <td><span style={{ fontWeight: 600 }}>{m.name}</span></td>
                  <td>{m.category}</td>
                  <td>
                    <code style={{ background: '#f4f7fb', padding: '2px 6px', borderRadius: 4 }}>{m.batch}</code>
                    {m.barcode && <div className="small text-muted mt-1">{m.barcode}</div>}
                  </td>
                  <td>
                    <span style={{ color: m.isExpired ? '#c62828' : '#555' }}>{m.expiry}</span>
                    {m.isExpired && <span className="badge-expired ms-1">Expired</span>}
                    {!m.isExpired && new Date(m.expiry) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && <span className="badge-warn ms-1">Expiring Soon</span>}
                  </td>
                  <td style={{ color: '#555' }}>₹{m.unitPrice}</td>
                  <td style={{ fontWeight: 600, color: '#1976d2' }}>₹{m.mrp}</td>
                  <td style={{ fontWeight: 600 }}>{m.stock}</td>
                  <td>{getStockBadge(m)}</td>
                  <td>
                    <button className="btn-icon edit" title="Edit" onClick={() => openEdit(m)}><Edit2 size={15} /></button>
                    <button className="btn-icon delete" title="Delete" onClick={() => handleDelete(m.id)}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
              {loading && <tr><td colSpan={10} className="text-center text-muted py-4">Loading inventory…</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', color: '#888', padding: 24 }}>
                    No medicines match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 12, fontSize: '0.82rem', color: '#888' }}>
          Showing {filtered.length} of {medicines.length} medicine records
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1.1rem', fontWeight: 600 }}>
            {editItem ? 'Edit Medicine' : 'Add New Medicine'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3">
            <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Medicine Name *</Form.Label>
            <Form.Control
              type="text"
              placeholder="e.g. Paracetamol 500mg"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            />
          </Form.Group>

          <Row>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Category</Form.Label>
                <Form.Select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Batch Number *</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="e.g. PCT002"
                  value={form.batchNumber}
                  onChange={e => setForm(f => ({ ...f, batchNumber: e.target.value }))}
                />
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3">
            <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Barcode (optional)</Form.Label>
            <Form.Control
              type="text"
              placeholder="Scan or enter a barcode"
              value={form.barcode}
              onChange={e => setForm(f => ({ ...f, barcode: e.target.value }))}
            />
          </Form.Group>

          <Row>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Unit Price (₹)</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  placeholder="Unit price"
                  value={form.unitPrice}
                  onChange={e => setForm(f => ({ ...f, unitPrice: e.target.value }))}
                />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>MRP (₹)</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  placeholder="Maximum retail price"
                  value={form.mrp}
                  onChange={e => setForm(f => ({ ...f, mrp: e.target.value }))}
                />
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Expiry Date *</Form.Label>
                <Form.Control
                  type="date"
                  value={form.expiryDate}
                  onChange={e => setForm(f => ({ ...f, expiryDate: e.target.value }))}
                />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Current Stock</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  placeholder="Quantity"
                  value={form.stockQty}
                  onChange={e => setForm(f => ({ ...f, stockQty: e.target.value }))}
                />
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-2">
            <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Supplier</Form.Label>
            <Form.Select value={form.supplierId} onChange={e => setForm(f => ({ ...f, supplierId: e.target.value }))}>
              <option value="">No supplier</option>
              {suppliers.map(supplier => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
            </Form.Select>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
          <Button style={{ background: '#1976d2', border: 'none' }} onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : editItem ? 'Update Medicine' : 'Add Medicine'}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default Inventory;
