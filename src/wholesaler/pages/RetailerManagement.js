import React, { useEffect, useState } from 'react';
import { Search, Phone, MapPin } from 'lucide-react';
import { Row, Col } from 'react-bootstrap';
import { apiRequest } from '../../services/api';

function RetailerManagement() {
  const [retailers, setRetailers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('retailers')
      .then(result => {
        if (active) {
          setRetailers((result.retailers || []).map(retailer => ({
            ...retailer,
            id: retailer._id,
            name: retailer.name || retailer.contact
          })));
        }
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load retailer accounts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = retailers.filter(retailer =>
    [retailer.name, retailer.contact, retailer.email, retailer.address]
      .some(value => String(value || '').toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <div className="pf-page-title">Retailer Management</div>
        <div className="pf-page-sub">Retailer accounts linked to your demo business and customers who have ordered from you.</div>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div className="alert alert-info" role="status">
        New retailer registrations appear here when the demo wholesaler is configured. Other retailers appear after placing their first order with you.
      </div>

      <Row className="g-3 mb-4">
        {!loading && filtered.map(retailer => (
          <Col xs={12} sm={6} xl={3} key={retailer.id}>
            <div className="pf-card" style={{ marginBottom: 0, height: '100%' }}>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#e8f5e9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#2e7d32', fontSize: '1.1rem' }}>
                {retailer.name ? retailer.name[0].toUpperCase() : 'R'}
              </div>
              <div style={{ marginTop: 12, fontWeight: 700, fontSize: '0.98rem', color: '#0d3b66' }}>{retailer.name}</div>
              <div style={{ fontSize: '0.82rem', color: '#666', marginTop: 2 }}>Contact: <strong>{retailer.contact || '—'}</strong></div>
              <div style={{ fontSize: '0.8rem', color: '#777', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                <MapPin size={13} /> {retailer.address || 'Address not provided'}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, paddingTop: 10, borderTop: '1px solid #f0f0f0', fontSize: '0.82rem' }}>
                <span style={{ color: '#1976d2', fontWeight: 600 }}>{retailer.orders} Orders</span>
                <span style={{ color: '#2e7d32', fontWeight: 700 }}>₹{Number(retailer.totalSpend || 0).toLocaleString()}</span>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      <div className="pf-card">
        <div className="section-header">
          <span className="pf-card-title" style={{ marginBottom: 0 }}>Retailer Directory</span>
          <div style={{ position: 'relative', width: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
            <input
              type="text"
              placeholder="Search retailers..."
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
                <th>Pharmacy Store</th>
                <th>Proprietor / Contact</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Address</th>
                <th>Orders</th>
                <th>Order Value</th>
              </tr>
            </thead>
            <tbody>
              {!loading && filtered.map((retailer, index) => (
                <tr key={retailer.id}>
                  <td style={{ color: '#888' }}>{index + 1}</td>
                  <td style={{ fontWeight: 600, color: '#0d3b66' }}>{retailer.name}</td>
                  <td>{retailer.contact || '—'}</td>
                  <td>{retailer.email || '—'}</td>
                  <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Phone size={12} color="#1976d2" />{retailer.phone || '—'}</span></td>
                  <td>{retailer.address || '—'}</td>
                  <td>{retailer.orders}</td>
                  <td style={{ fontWeight: 600, color: '#2e7d32' }}>₹{Number(retailer.totalSpend || 0).toLocaleString()}</td>
                </tr>
              ))}
              {loading && <tr><td colSpan={8} className="text-center text-muted py-4">Loading retailers…</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan={8} className="text-center text-muted py-4">No retailers found for this account.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default RetailerManagement;
