import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Search, Phone, Mail, MapPin } from 'lucide-react';
import { Modal, Form, Button, Row, Col } from 'react-bootstrap';
import { apiRequest } from '../../services/api';

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', contact: '', phone: '', email: '', city: '', address: '' });

  useEffect(() => {
    let active = true;
    apiRequest('suppliers')
      .then(result => {
        if (active) setSuppliers((result.suppliers || []).map(supplier => ({
          ...supplier,
          id: supplier._id,
          medicines: supplier.productCount || 0
        })));
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load suppliers.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.contact.toLowerCase().includes(search.toLowerCase()) ||
    s.city.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setForm({ name: '', contact: '', phone: '', email: '', city: '', address: '' });
    setEditItem(null);
    setError('');
    setShowModal(true);
  };

  const openEdit = s => {
    setForm({
      name: s.name || '',
      contact: s.contact || '',
      phone: s.phone || '',
      email: s.email || '',
      city: s.city || '',
      address: s.address || ''
    });
    setEditItem(s);
    setError('');
    setShowModal(true);
  };

  const handleDelete = async id => {
    if (window.confirm('Are you sure you want to remove this supplier?')) {
      try {
        await apiRequest(`suppliers/${id}`, { method: 'DELETE' });
        setSuppliers(prev => prev.filter(s => s.id !== id));
        setError('');
      } catch (requestError) {
        setError(requestError.message || 'Could not remove supplier.');
      }
    }
  };

  const handleSave = async () => {
    if (!form.name || !form.contact) {
      setError('Supplier name and contact person are required.');
      return;
    }
    setSaving(true);
    try {
      await apiRequest(editItem ? `suppliers/${editItem.id}` : 'suppliers', {
        method: editItem ? 'PATCH' : 'POST',
        body: form
      });
      const refreshed = await apiRequest('suppliers');
      setSuppliers((refreshed.suppliers || []).map(supplier => ({
        ...supplier,
        id: supplier._id,
        medicines: supplier.productCount || 0
      })));
      setError('');
      setShowModal(false);
    } catch (requestError) {
      setError(requestError.message || 'Could not save supplier.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div className="pf-page-title">Suppliers</div>
          <div className="pf-page-sub">Manage verified pharmaceutical manufacturers and distributor contacts.</div>
        </div>
        <button className="btn-pf-primary" onClick={openAdd}>
          <Plus size={16} /> Add Supplier
        </button>
      </div>

      {/* Supplier cards */}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <Row className="g-3 mb-4">
        {!loading && suppliers.map(s => (
          <Col xs={12} sm={6} xl={3} key={s.id}>
            <div className="pf-card" style={{ marginBottom: 0, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ width: 44, height: 44, borderRadius: 10, background: '#e3f2fd', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#1976d2', fontSize: '1.1rem' }}>
                    {s.name[0]}
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="btn-icon edit" title="Edit" onClick={() => openEdit(s)}><Edit2 size={14} /></button>
                    <button className="btn-icon delete" title="Delete" onClick={() => handleDelete(s.id)}><Trash2 size={14} /></button>
                  </div>
                </div>
                <div style={{ marginTop: 12, fontWeight: 700, fontSize: '0.98rem', color: '#0d3b66' }}>{s.name}</div>
                <div style={{ fontSize: '0.82rem', color: '#666', marginTop: 2 }}>Contact: <strong>{s.contact}</strong></div>
                <div style={{ fontSize: '0.8rem', color: '#777', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                  <MapPin size={13} /> {s.city}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, paddingTop: 10, borderTop: '1px solid #f0f0f0', fontSize: '0.82rem' }}>
                <span style={{ color: '#1976d2', fontWeight: 600 }}>{s.medicines} Products</span>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Directory Table */}
      <div className="pf-card">
        <div className="section-header">
          <span className="pf-card-title" style={{ marginBottom: 0 }}>Supplier Directory</span>
          <div style={{ position: 'relative', width: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
            <input
              type="text"
              placeholder="Search suppliers..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', paddingLeft: 30, paddingRight: 10, paddingTop: 6, paddingBottom: 6, fontSize: '0.83rem', border: '1px solid #e0e0e0', borderRadius: 8 }}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="pf-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Company Name</th>
                <th>Contact Person</th>
                <th>Phone Number</th>
                <th>Email Address</th>
                <th>City</th>
                <th>Products Supplied</th>
                <th>Address</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!loading && filtered.map((s, i) => (
                <tr key={s.id}>
                  <td style={{ color: '#888' }}>{i + 1}</td>
                  <td style={{ fontWeight: 600, color: '#0d3b66' }}>{s.name}</td>
                  <td>{s.contact}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.84rem' }}>
                      <Phone size={12} color="#1976d2" /> {s.phone}
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.84rem', color: '#555' }}>
                      <Mail size={12} color="#888" /> {s.email}
                    </span>
                  </td>
                  <td>{s.city}</td>
                  <td style={{ fontWeight: 500 }}>{s.medicines} items</td>
                  <td>{s.address || '—'}</td>
                  <td>
                    <button className="btn-icon edit" title="Edit" onClick={() => openEdit(s)}><Edit2 size={14} /></button>
                    <button className="btn-icon delete" title="Delete" onClick={() => handleDelete(s.id)}><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
              {loading && <tr><td colSpan={9} className="text-center text-muted py-4">Loading suppliers…</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', color: '#888', padding: 20 }}>
                    No suppliers matched your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Supplier Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1.1rem', fontWeight: 600 }}>
            {editItem ? 'Edit Supplier Details' : 'Add New Supplier'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Supplier Name *</Form.Label>
                <Form.Control
                  placeholder="e.g. MedPlus Pharma"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Contact Person *</Form.Label>
                <Form.Control
                  placeholder="e.g. Rajan Kumar"
                  value={form.contact}
                  onChange={e => setForm(f => ({ ...f, contact: e.target.value }))}
                />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Phone Number</Form.Label>
                <Form.Control
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Email Address</Form.Label>
                <Form.Control
                  placeholder="contact@supplier.com"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>City / Location</Form.Label>
                <Form.Control
                  placeholder="e.g. Mumbai"
                  value={form.city}
                  onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Address</Form.Label>
                <Form.Control
                  placeholder="Street address"
                  value={form.address}
                  onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
          <Button style={{ background: '#1976d2', border: 'none' }} onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save Supplier'}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default Suppliers;
