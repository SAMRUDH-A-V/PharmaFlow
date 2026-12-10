import React, { useState } from 'react';
import { Row, Col, Form, Button } from 'react-bootstrap';

const DEFAULT_RETAILER_PROFILE = {
  name: 'Retail Pharmacy User',
  email: 'retailer@gmail.com',
  phone: '+91 98000 12345',
  shop: 'City Care Pharmacy',
  city: 'Chennai',
  gst: '33AAAAA0000A1Z5'
};

function Profile() {
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('pharmaflow_retailer_profile');
      return saved ? JSON.parse(saved) : DEFAULT_RETAILER_PROFILE;
    } catch {
      return DEFAULT_RETAILER_PROFILE;
    }
  });

  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    try {
      localStorage.setItem('pharmaflow_retailer_profile', JSON.stringify(profile));
    } catch (e) {
      console.error(e);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div>
      <div className="pf-page-title">Retailer Profile</div>
      <div className="pf-page-sub">Manage your registered pharmacy details, billing address, and contact information.</div>

      <Row className="g-3 mt-1">
        <Col xs={12} lg={8}>
          <div className="pf-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#1976d2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '1.4rem' }}>
                R
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#0d3b66' }}>{profile.shop}</div>
                <div style={{ color: '#777', fontSize: '0.85rem' }}>{profile.name} · {profile.email}</div>
                <span className="badge-instock" style={{ marginTop: 4, display: 'inline-block' }}>
                  Verified Retailer Account
                </span>
              </div>
            </div>

            <div className="pf-card-title">Edit Store & Contact Details</div>
            <Row>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>Pharmacist / Owner Name</Form.Label>
                  <Form.Control
                    value={profile.name}
                    onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>Email Address</Form.Label>
                  <Form.Control
                    type="email"
                    value={profile.email}
                    onChange={e => setProfile(p => ({ ...p, email: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>Phone Number</Form.Label>
                  <Form.Control
                    value={profile.phone}
                    onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>Pharmacy Store Name</Form.Label>
                  <Form.Control
                    value={profile.shop}
                    onChange={e => setProfile(p => ({ ...p, shop: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>City / Location</Form.Label>
                  <Form.Control
                    value={profile.city}
                    onChange={e => setProfile(p => ({ ...p, city: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>Drug License / GSTIN</Form.Label>
                  <Form.Control
                    value={profile.gst}
                    onChange={e => setProfile(p => ({ ...p, gst: e.target.value }))}
                  />
                </Form.Group>
              </Col>
            </Row>

            {saved && (
              <div className="alert alert-success py-2" style={{ fontSize: '0.88rem' }}>
                ✓ Profile changes updated and saved to session!
              </div>
            )}

            <Button className="btn-pf-primary" onClick={handleSave}>
              Save Profile Changes
            </Button>
          </div>
        </Col>

        <Col xs={12} lg={4}>
          <div className="pf-card">
            <div className="pf-card-title">Account Summary</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#777' }}>Total Orders Placed:</span>
                <strong>3 Orders</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#777' }}>Lifetime Spend:</span>
                <strong style={{ color: '#1976d2' }}>₹335</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#777' }}>Credit Limit:</span>
                <strong style={{ color: '#2e7d32' }}>₹50,000 (Available)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#777' }}>Membership:</span>
                <span className="badge-instock">Verified Tier 1</span>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default Profile;
