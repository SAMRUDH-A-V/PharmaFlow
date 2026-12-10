import React, { useEffect, useState } from 'react';
import { Row, Col, Form, Button } from 'react-bootstrap';
import { useRole } from '../../contexts/RoleContext';
import { apiRequest } from '../../services/api';

function Profile() {
  const { user, token, updateUser } = useRole();
  const [profile, setProfile] = useState(() => ({
    name: user ? user.name : '',
    email: user ? user.email : '',
    businessName: user ? user.businessName : '',
    phone: user ? user.phone : '',
    address: user ? user.address : ''
  }));
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setProfile({
      name: user ? user.name : '',
      email: user ? user.email : '',
      businessName: user ? user.businessName : '',
      phone: user ? user.phone : '',
      address: user ? user.address : ''
    });
  }, [user]);

  const handleSave = async () => {
    if (!profile.name.trim() || !profile.businessName.trim()) {
      setError('Your name and pharmacy/business name are required.');
      return;
    }

    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const result = await apiRequest('auth/me', {
        method: 'PATCH',
        token,
        body: {
          name: profile.name.trim(),
          businessName: profile.businessName.trim(),
          phone: profile.phone.trim(),
          address: profile.address.trim()
        }
      });
      updateUser(result.user);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (saveError) {
      setError(saveError.message || 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="pf-page-title">Retailer Profile</div>
      <div className="pf-page-sub">Update the pharmacy details wholesalers see on your orders.</div>

      <Row className="g-3 mt-1">
        <Col xs={12} lg={8}>
          <div className="pf-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#1976d2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '1.4rem' }}>
                R
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#0d3b66' }}>{profile.businessName || 'Your Pharmacy'}</div>
                <div style={{ color: '#777', fontSize: '0.85rem' }}>{profile.name} · {profile.email}</div>
                <span className="badge-instock" style={{ marginTop: 4, display: 'inline-block' }}>
                  Retailer Account
                </span>
              </div>
            </div>

            {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
            {saved && (
              <div className="alert alert-success py-2" role="status">
                Pharmacy profile saved to your account.
              </div>
            )}

            <div className="pf-card-title">Account & Pharmacy Details</div>
            <Row>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Your name</Form.Label>
                  <Form.Control
                    value={profile.name}
                    onChange={event => setProfile(current => ({ ...current, name: event.target.value }))}
                    autoComplete="name"
                    required
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Email address</Form.Label>
                  <Form.Control type="email" value={profile.email} readOnly />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Pharmacy / Display Name</Form.Label>
                  <Form.Control
                    value={profile.businessName}
                    onChange={event => setProfile(current => ({ ...current, businessName: event.target.value }))}
                    autoComplete="organization"
                    required
                  />
                </Form.Group>
              </Col>
              <Col xs={12} sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Phone number</Form.Label>
                  <Form.Control
                    value={profile.phone}
                    onChange={event => setProfile(current => ({ ...current, phone: event.target.value }))}
                    autoComplete="tel"
                  />
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group className="mb-3">
                  <Form.Label>Business address</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={profile.address}
                    onChange={event => setProfile(current => ({ ...current, address: event.target.value }))}
                    autoComplete="street-address"
                  />
                </Form.Group>
              </Col>
            </Row>

            <Button className="btn-pf-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save Profile Changes'}
            </Button>
          </div>
        </Col>

        <Col xs={12} lg={4}>
          <div className="pf-card">
            <div className="pf-card-title">Account Summary</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ color: '#777' }}>Account type</span>
                <strong>Retailer</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ color: '#777' }}>Email</span>
                <strong className="text-break text-end">{profile.email}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ color: '#777' }}>Pharmacy</span>
                <strong className="text-end">{profile.businessName || 'Not set'}</strong>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default Profile;
