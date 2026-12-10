import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Button } from 'react-bootstrap';

const DEFAULT_PROFILE = {
  name: 'Wholesaler Admin',
  email: 'admin@gmail.com',
  phone: '+91 98765 43210',
  business: 'PharmaFlow Wholesale Hub',
  city: 'Mumbai',
  gst: '27AAAAA0000A1Z5'
};

const DEFAULT_NOTIF = {
  lowStock: true,
  expiry: true,
  newOrder: true,
  salesReport: false
};

function Settings() {
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('pharmaflow_wholesaler_settings');
      return saved ? JSON.parse(saved) : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });

  const [notif, setNotif] = useState(() => {
    try {
      const saved = localStorage.getItem('pharmaflow_wholesaler_notif');
      return saved ? JSON.parse(saved) : DEFAULT_NOTIF;
    } catch {
      return DEFAULT_NOTIF;
    }
  });

  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    try {
      localStorage.setItem('pharmaflow_wholesaler_settings', JSON.stringify(profile));
      localStorage.setItem('pharmaflow_wholesaler_notif', JSON.stringify(notif));
    } catch (e) {
      console.error(e);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const toggleNotif = (key) => {
    setNotif(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('pharmaflow_wholesaler_notif', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  return (
    <div>
      <div className="pf-page-title">Settings</div>
      <div className="pf-page-sub">Manage your wholesaler business information, preferences, and system alerts.</div>

      <Row className="g-3">
        <Col xs={12} lg={8}>
          <div className="pf-card">
            <div className="pf-card-title">Business & Profile Information</div>
            <Row>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>Full Name</Form.Label>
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
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>Business / Store Name</Form.Label>
                  <Form.Control
                    value={profile.business}
                    onChange={e => setProfile(p => ({ ...p, business: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>City</Form.Label>
                  <Form.Control
                    value={profile.city}
                    onChange={e => setProfile(p => ({ ...p, city: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555' }}>GSTIN Number</Form.Label>
                  <Form.Control
                    value={profile.gst}
                    onChange={e => setProfile(p => ({ ...p, gst: e.target.value }))}
                  />
                </Form.Group>
              </Col>
            </Row>

            {saved && (
              <div className="alert alert-success py-2" style={{ fontSize: '0.88rem' }}>
                ✓ Settings saved successfully and stored in browser session!
              </div>
            )}

            <Button className="btn-pf-primary" onClick={handleSave}>
              Save Profile Changes
            </Button>
          </div>
        </Col>

        <Col xs={12} lg={4}>
          <div className="pf-card">
            <div className="pf-card-title">Notification Alerts</div>
            {[
              ['lowStock', 'Low Stock Level Alerts'],
              ['expiry', 'Near-Expiry Reminders'],
              ['newOrder', 'Retailer Order Alerts'],
              ['salesReport', 'Weekly Performance Digest'],
            ].map(([key, label]) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #f0f0f0' }}>
                <span style={{ fontSize: '0.86rem', color: '#333' }}>{label}</span>
                <div
                  onClick={() => toggleNotif(key)}
                  style={{
                    width: 44,
                    height: 24,
                    borderRadius: 12,
                    background: notif[key] ? '#1976d2' : '#ccc',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'background 0.2s'
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 2,
                      left: notif[key] ? 22 : 2,
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: '#fff',
                      transition: 'left 0.2s'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pf-card" style={{ marginTop: 0 }}>
            <div className="pf-card-title">System Status</div>
            <div style={{ fontSize: '0.85rem', color: '#555', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Application:</span>
                <strong>PharmaFlow v2.0</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Current Role:</span>
                <span className="badge-instock">Wholesaler</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Database Mode:</span>
                <span style={{ color: '#1976d2', fontWeight: 600 }}>Local Mock State</span>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default Settings;
