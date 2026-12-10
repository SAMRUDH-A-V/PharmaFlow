import React from 'react';
import { Navbar, Container } from 'react-bootstrap';
import { useRole } from '../contexts/RoleContext';
import { useNavigate } from 'react-router-dom';

function Header({ title }) {
  const { logout } = useRole();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Navbar bg="primary" variant="dark" className="px-4" style={{ height: '56px' }}>
      <Container fluid>
        <Navbar.Brand>{title} - PharmaFlow</Navbar.Brand>
        <Navbar.Toggle />
        <Navbar.Collapse className="justify-content-end">
          <Navbar.Text className="me-3" style={{ cursor: 'pointer' }} onClick={handleLogout}>
            Logout
          </Navbar.Text>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default Header;

