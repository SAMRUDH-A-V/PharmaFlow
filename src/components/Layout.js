import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home, Package, FileText, ShoppingBag, ShoppingCart, Users,
  Store, BarChart2, MessageCircle, Settings, LogOut, Bell
} from 'lucide-react';
import { useRole } from '../contexts/RoleContext';
import { useCart } from '../contexts/CartContext';
import { useNavigate } from 'react-router-dom';

const wholesalerMenu = [
  { to: 'dashboard', label: 'Dashboard', icon: Home },
  { to: 'inventory', label: 'Medicine Inventory', icon: Package },
  { to: 'batch', label: 'Batch & Expiry', icon: FileText },
  { to: 'purchases', label: 'Purchases', icon: ShoppingBag },
  { to: 'sales', label: 'Sales & Billing', icon: ShoppingCart },
  { to: 'suppliers', label: 'Suppliers', icon: Users },
  { to: 'retailers', label: 'Retailer Management', icon: Store },
  { to: 'reports', label: 'Reports & Analytics', icon: BarChart2 },
  { to: 'ai-assistant', label: 'AI Assistant', icon: MessageCircle },
  { to: 'settings', label: 'Settings', icon: Settings },
];

const retailerMenu = [
  { to: 'dashboard', label: 'Dashboard', icon: Home },
  { to: 'browse', label: 'Browse Medicines', icon: Package },
  { to: 'cart', label: 'Cart', icon: ShoppingCart, hasBadge: true },
  { to: 'orders', label: 'My Orders', icon: ShoppingBag },
  { to: 'history', label: 'Order History', icon: FileText },
  { to: 'profile', label: 'Profile', icon: Users },
  { to: 'ai-assistant', label: 'AI Assistant', icon: MessageCircle },
];

export function Sidebar({ role }) {
  const items = role === 'wholesaler' ? wholesalerMenu : retailerMenu;
  const { logout } = useRole();
  const { totalCount } = useCart();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="pf-sidebar">
      <div className="pf-sidebar-logo">
        <h5>PharmaFlow</h5>
        <small>Pharma Inventory & Business Management</small>
      </div>
      <div className="pf-sidebar-nav">
        {items.map(({ to, label, icon: Icon, hasBadge }) => {
          return (
            <NavLink
              key={to}
              to={`/${role}/${to}`}
              className={({ isActive }) => 'pf-nav-item' + (isActive ? ' active' : '')}
            >
              <Icon size={17} className="icon" />
              <span style={{ flex: 1 }}>{label}</span>
              {hasBadge && totalCount > 0 && (
                <span
                  style={{
                    background: '#2196f3',
                    color: '#fff',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '1px 7px',
                    borderRadius: 10,
                    marginLeft: 'auto'
                  }}
                >
                  {totalCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>
      <div style={{ padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <button
          className="pf-nav-item"
          style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', color: 'rgba(255,255,255,0.65)', cursor: 'pointer' }}
          onClick={handleLogout}
        >
          <LogOut size={17} className="icon" />
          Logout
        </button>
      </div>
    </div>
  );
}

export function TopBar({ role }) {
  const [showProfile, setShowProfile] = useState(false);
  const { logout } = useRole();
  const { totalCount } = useCart();
  const navigate = useNavigate();

  return (
    <div className="pf-topbar">
      <div className="search-box">
        <input placeholder="Search medicines, batches..." />
      </div>
      <div style={{ flex: 1 }} />

      {/* Retailer Cart Quick Icon in Topbar */}
      {role === 'retailer' && (
        <button
          className="pf-topbar notif-btn"
          onClick={() => navigate('/retailer/cart')}
          title="Shopping Cart"
          style={{ marginRight: 6 }}
        >
          <ShoppingCart size={20} />
          {totalCount > 0 && (
            <span className="notif-badge" style={{ background: '#1976d2' }}>
              {totalCount}
            </span>
          )}
        </button>
      )}

      <button className="pf-topbar notif-btn">
        <Bell size={20} />
        <span className="notif-badge">3</span>
      </button>

      <div style={{ position: 'relative' }}>
        <div className="pf-avatar" onClick={() => setShowProfile(v => !v)}>
          {role === 'wholesaler' ? 'W' : 'R'}
        </div>
        {showProfile && (
          <div style={{
            position: 'absolute', right: 0, top: '44px', background: '#fff',
            border: '1px solid #e0e0e0', borderRadius: 10, minWidth: 160,
            boxShadow: '0 4px 12px rgba(0,0,0,0.12)', zIndex: 999, padding: '8px 0'
          }}>
            <div style={{ padding: '8px 16px', fontSize: '0.85rem', color: '#555' }}>
              {role === 'wholesaler' ? 'Wholesaler Admin' : 'Retailer User'}
            </div>
            <hr style={{ margin: '4px 0' }} />
            <button
              onClick={() => { logout(); navigate('/login'); }}
              style={{ width: '100%', padding: '8px 16px', border: 'none', background: 'none', textAlign: 'left', fontSize: '0.85rem', color: '#c62828', cursor: 'pointer' }}
            >
              Logout
            </button>
          </div>
        )}
      </div>
      <span style={{ fontSize: '0.85rem', color: '#555', marginLeft: 8, fontWeight: 600 }}>
        {role === 'wholesaler' ? 'Wholesaler' : 'Retailer'} ▾
      </span>
    </div>
  );
}
