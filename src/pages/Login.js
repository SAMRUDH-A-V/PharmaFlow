import React, { useState } from 'react';
import { Card, Row, Col, Form, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useRole } from '../contexts/RoleContext';
import { apiRequest } from '../services/api';

const DEMO_PASSWORD = 'PharmaFlowDemo!2026';
const DEMO_WHOLESALER = {
  email: 'wholesaler@pharmaflow.demo',
  password: DEMO_PASSWORD
};
const DEMO_RETAILERS = [
  { email: 'retailer@pharmaflow.demo', name: 'City Care Pharmacy' },
  { email: 'medplus.blr@pharmaflow.demo', name: 'Apollo MedPoint Pharmacy' },
  { email: 'greenleaf@pharmaflow.demo', name: 'GreenLeaf Health Mart' },
  { email: 'lifeline@pharmaflow.demo', name: 'LifeLine Chemist & Druggist' }
].map(retailer => ({ ...retailer, password: DEMO_PASSWORD }));

function Login() {
  const [mode, setMode] = useState('login');
  const [selectedRole, setSelectedRole] = useState('wholesaler');
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [selectedDemoRetailer, setSelectedDemoRetailer] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { login } = useRole();

  const fillDemoWholesaler = () => {
    setSelectedRole('wholesaler');
    setSelectedDemoRetailer('');
    setEmail(DEMO_WHOLESALER.email);
    setPassword(DEMO_WHOLESALER.password);
    setBusinessName('');
    setError('');
  };

  const fillDemoRetailer = emailValue => {
    const retailer = DEMO_RETAILERS.find(account => account.email === emailValue);
    setSelectedDemoRetailer(emailValue);
    setEmail(emailValue);
    setPassword(retailer ? retailer.password : '');
    setBusinessName('');
    setError('');
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    if (mode === 'register' && !name.trim()) {
      setError('Your name is required.');
      return;
    }
    if (mode === 'register' && !businessName.trim()) {
      setError('Your pharmacy/business name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const registering = mode === 'register';
      const result = await apiRequest(registering ? 'auth/register' : 'auth/login', {
        method: 'POST',
        auth: false,
        body: registering
          ? { name: name.trim(), businessName: businessName.trim(), email, password, role: 'retailer' }
          : { email, password }
      });
      if (!result.user || !result.token || !['wholesaler', 'retailer'].includes(result.user.role)) {
        throw new Error('The server returned an invalid login response.');
      }
      if (!registering && result.user.role !== selectedRole) {
        setError(`This account is registered as a ${result.user.role}. Select that role and try again.`);
        return;
      }
      let authenticatedUser = result.user;
      if (!registering && result.user.role === 'retailer' && businessName.trim()) {
        const profileResult = await apiRequest('auth/me', {
          method: 'PATCH',
          token: result.token,
          body: { businessName: businessName.trim() }
        });
        authenticatedUser = profileResult.user;
      }
      login(result.token, authenticatedUser);
      navigate(`/${authenticatedUser.role}/dashboard`);
    } catch (loginError) {
      setError(loginError.message || (mode === 'register' ? 'Registration failed.' : 'Sign in failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="d-flex min-vh-100" style={{ backgroundColor: 'var(--light-bg)' }}>
      <div className="col-md-6 d-none d-md-flex flex-column justify-content-center align-items-start p-5" style={{ backgroundColor: '#0d3b66', color: '#fff' }}>
        <h1 className="display-4 fw-bold mb-4">PharmaFlow</h1>
        <p className="lead mb-4">All-in-one Pharma Inventory &amp; Business Management System.</p>
        <ul className="list-unstyled">
          <li className="mb-2"><i className="bi bi-check2-circle me-2" />Real-time stock tracking</li>
          <li className="mb-2"><i className="bi bi-check2-circle me-2" />Automated billing &amp; reports</li>
          <li className="mb-2"><i className="bi bi-check2-circle me-2" />AI business assistant</li>
        </ul>
      </div>

      <div className="col-md-6 d-flex align-items-center justify-content-center p-4">
        <Card className="shadow-sm" style={{ width: '100%', maxWidth: '440px' }}>
          <Card.Body>
            <Card.Title className="text-center mb-3" style={{ color: '#0d3b66' }}>
              {mode === 'register' ? 'Create Retailer Account' : 'Sign In'}
            </Card.Title>
            <div className="d-flex justify-content-center gap-2 mb-3">
              <Button variant={mode === 'login' ? 'primary' : 'outline-primary'} onClick={() => { setMode('login'); setError(''); }}>
                Sign In
              </Button>
              <Button variant={mode === 'register' ? 'primary' : 'outline-primary'} onClick={() => { setMode('register'); setError(''); }}>
                Register Retailer
              </Button>
            </div>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            <Form onSubmit={handleSubmit}>
              {mode === 'register' ? (
                <>
                  <Form.Group className="mb-3" controlId="registerName">
                    <Form.Label>Your name</Form.Label>
                    <Form.Control value={name} onChange={e => setName(e.target.value)} required autoComplete="name" />
                  </Form.Group>
                  <Form.Group className="mb-3" controlId="businessName">
                    <Form.Label className="fw-semibold">Pharmacy / Business Name</Form.Label>
                    <Form.Control value={businessName} onChange={e => setBusinessName(e.target.value)} autoComplete="organization" required />
                    <Form.Text className="text-muted">This name appears to wholesalers on your orders.</Form.Text>
                  </Form.Group>
                </>
              ) : (
                <>
                  <Form.Group className="mb-3" controlId="roleSelect">
                    <Form.Label>Sign in as</Form.Label>
                    <Form.Select value={selectedRole} onChange={e => { setSelectedRole(e.target.value); setSelectedDemoRetailer(''); }}>
                      <option value="wholesaler">Wholesaler</option>
                      <option value="retailer">Retailer</option>
                    </Form.Select>
                  </Form.Group>
                  {selectedRole === 'wholesaler' ? (
                    <div className="d-flex gap-2 mb-3">
                      <Button type="button" size="sm" variant="outline-secondary" onClick={fillDemoWholesaler}>Fill demo wholesaler</Button>
                    </div>
                  ) : (
                    <>
                      <Form.Group className="mb-3" controlId="demoRetailerSelect">
                        <Form.Label>Demo Retailer</Form.Label>
                        <Form.Select value={selectedDemoRetailer} onChange={e => fillDemoRetailer(e.target.value)}>
                          <option value="">Choose an account to autofill</option>
                          {DEMO_RETAILERS.map(retailer => (
                            <option key={retailer.email} value={retailer.email}>{retailer.name}</option>
                          ))}
                        </Form.Select>
                        <Form.Text className="text-muted">Select a demo pharmacy to fill its email and password.</Form.Text>
                      </Form.Group>
                      <Form.Group className="mb-3" controlId="businessNameOverride">
                        <Form.Label>Pharmacy / Display Name Override (optional)</Form.Label>
                        <Form.Control
                          value={businessName}
                          onChange={e => setBusinessName(e.target.value)}
                          autoComplete="organization"
                          placeholder="Leave blank to keep the account name"
                        />
                        <Form.Text className="text-muted">Saved to the retailer account and shown on future orders.</Form.Text>
                      </Form.Group>
                    </>
                  )}
                </>
              )}
              <Form.Group className="mb-3" controlId="email">
                <Form.Label>Email address</Form.Label>
                <Form.Control type="email" placeholder="name@example.com" value={email} onChange={e => { setEmail(e.target.value); setSelectedDemoRetailer(''); }} required autoComplete="email" />
              </Form.Group>
              <Form.Group className="mb-3" controlId="password">
                <Form.Label>Password</Form.Label>
                <Row className="g-0">
                  <Col xs={8}>
                    <Form.Control type={showPassword ? 'text' : 'password'} placeholder={mode === 'register' ? 'At least 8 characters' : 'Password'} value={password} onChange={e => setPassword(e.target.value)} required autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
                  </Col>
                  <Col xs={4}>
                    <Button type="button" variant="outline-secondary" className="w-100" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</Button>
                  </Col>
                </Row>
              </Form.Group>
              <Button variant="primary" type="submit" className="w-100" disabled={submitting} style={{ backgroundColor: '#1976d2', borderColor: '#1976d2' }}>
                {submitting ? 'Please wait…' : mode === 'register' ? 'Create Account' : 'Sign In'}
              </Button>
            </Form>
          </Card.Body>
        </Card>
      </div>
    </div>
  );
}

export default Login;
