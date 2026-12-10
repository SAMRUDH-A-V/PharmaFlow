import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home, Package, FileText, ShoppingBag, ShoppingCart, Users,
  Store, BarChart2, MessageCircle, Settings, LogOut, Bell
} from 'lucide-react';
import { useRole } from '../contexts/RoleContext';
import { useCart } from '../contexts/CartContext';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';

const wholesalerMenu = [
  { to: 'dashboard', label: 'Dashboard', icon: Home },
  { to: 'inventory', label: 'Medicine Inventory', icon: Package },
  { to: 'batch', label: 'Batch & Expiry', icon: FileText },
  { to: 'purchases', label: 'Purchases', icon: ShoppingBag },
  { to: 'sales', label: 'Sales & Billing', icon: ShoppingCart },
  { to: 'suppliers', label: 'Suppliers', icon: Users },
  { to: 'retailers', label: 'Retailer Management', icon: Store },
  { to: 'orders', label: 'Orders', icon: ShoppingBag },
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
  const { user } = useRole();
  const identity = user && (user.id || user.email);
  const readStorageKey = identity && user.role
    ? `pharmaflow_notification_read_${user.role}_${identity}`
    : null;

  return (
    <TopBarContent
      key={readStorageKey || 'pharmaflow-notifications-anonymous'}
      role={role}
      user={user}
      readStorageKey={readStorageKey}
    />
  );
}

function readStoredNotificationIds(storageKey) {
  if (!storageKey) return new Set();
  try {
    const savedIds = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
    return Array.isArray(savedIds)
      ? new Set(savedIds.filter(id => typeof id === 'string'))
      : new Set();
  } catch (error) {
    console.warn('Unable to restore read PharmaFlow notifications.', error);
    return new Set();
  }
}

function TopBarContent({ role, user, readStorageKey }) {
  const { logout, token } = useRole();
  const { totalCount } = useCart();
  const navigate = useNavigate();
  const [openDropdown, setOpenDropdown] = useState(null);
  const [notificationData, setNotificationData] = useState({ orders: [], medicines: [] });
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState('');
  const [readNotificationIds, setReadNotificationIds] = useState(
    () => readStoredNotificationIds(readStorageKey)
  );
  const notificationsRef = useRef(null);
  const profileRef = useRef(null);

  const fetchNotifications = useCallback(async (isActive = () => true) => {
    if (!token || !role) return;
    setNotificationLoading(true);
    setNotificationError('');
    try {
      const requests = [apiRequest('orders')];
      if (role === 'wholesaler') requests.push(apiRequest('medicines'));
      const [ordersResult, medicinesResult] = await Promise.all(requests);
      if (!isActive()) return;
      setNotificationData({
        orders: ordersResult.orders || [],
        medicines: medicinesResult ? medicinesResult.medicines || [] : []
      });
    } catch (error) {
      if (isActive()) setNotificationError(error.message || 'Could not load notifications.');
    } finally {
      if (isActive()) setNotificationLoading(false);
    }
  }, [role, token]);

  useEffect(() => {
    if (!token || !role) {
      setNotificationData({ orders: [], medicines: [] });
      setNotificationLoading(false);
      return undefined;
    }
    let active = true;
    const refresh = () => fetchNotifications(() => active);
    refresh();
    const intervalId = window.setInterval(refresh, 60000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [fetchNotifications, role, token]);

  useEffect(() => {
    if (!readStorageKey) return;
    try {
      if (readNotificationIds.size) {
        sessionStorage.setItem(readStorageKey, JSON.stringify([...readNotificationIds]));
      } else {
        sessionStorage.removeItem(readStorageKey);
      }
    } catch (error) {
      console.warn('Unable to save read PharmaFlow notifications.', error);
    }
  }, [readNotificationIds, readStorageKey]);

  useEffect(() => {
    const closeOnOutsideClick = event => {
      if (
        !notificationsRef.current?.contains(event.target) &&
        !profileRef.current?.contains(event.target)
      ) {
        setOpenDropdown(null);
      }
    };
    const closeOnEscape = event => {
      if (event.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const notifications = useMemo(() => {
    const result = [];
    if (role === 'retailer') {
      notificationData.orders
        .filter(order => ['Pending', 'Approved', 'Dispatched'].includes(order.status))
        .forEach(order => {
          result.push({
            id: `order-${order._id || order.orderNumber}-${order.status}`,
            title: `Order ${order.orderNumber || 'update'}`,
            detail: `Status: ${order.status}`,
            to: '/retailer/orders'
          });
        });
      return result;
    }

    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    notificationData.orders
      .filter(order => order.status === 'Pending')
      .forEach(order => {
        const retailer = order.retailerId && (
          order.retailerId.businessName || order.retailerId.name
        );
        result.push({
          id: `order-${order._id || order.orderNumber}-${order.status}`,
          title: `Incoming order ${order.orderNumber || ''}`.trim(),
          detail: retailer ? `From ${retailer}` : 'A retailer order is awaiting review.',
          to: '/wholesaler/orders'
        });
      });

    notificationData.medicines
      .filter(medicine => Number(medicine.stockQty) <= Number(medicine.minStockLevel) || Number(medicine.stockQty) === 0)
      .forEach(medicine => {
        result.push({
          id: `low-stock-${medicine._id}-${medicine.stockQty}`,
          title: `Low stock: ${medicine.name}`,
          detail: `${medicine.stockQty} left · reorder level ${medicine.minStockLevel}`,
          to: '/wholesaler/inventory'
        });
      });

    notificationData.medicines
      .filter(medicine => {
        const expiryDate = new Date(medicine.expiryDate);
        return medicine.isExpired === true || expiryDate <= now;
      })
      .forEach(medicine => {
        result.push({
          id: `expired-${medicine._id}`,
          title: `Expired batch: ${medicine.name}`,
          detail: `Batch ${medicine.batchNumber || '—'} · review immediately`,
          to: '/wholesaler/inventory'
        });
      });

    notificationData.medicines
      .filter(medicine => {
        const expiryDate = new Date(medicine.expiryDate);
        return expiryDate > now && expiryDate <= thirtyDaysFromNow;
      })
      .forEach(medicine => {
        result.push({
          id: `expiring-${medicine._id}`,
          title: `Expiring soon: ${medicine.name}`,
          detail: `Batch ${medicine.batchNumber || '—'} · ${new Date(medicine.expiryDate).toLocaleDateString()}`,
          to: '/wholesaler/inventory'
        });
      });
    return result;
  }, [notificationData, role]);

  const unreadNotifications = notifications.filter(item => !readNotificationIds.has(item.id));

  const toggleNotifications = () => {
    const nextDropdown = openDropdown === 'notifications' ? null : 'notifications';
    setOpenDropdown(nextDropdown);
    if (nextDropdown) fetchNotifications();
  };

  const markNotificationRead = notification => {
    setReadNotificationIds(previous => new Set(previous).add(notification.id));
    setOpenDropdown(null);
    navigate(notification.to);
  };

  const markAllNotificationsRead = () => {
    setReadNotificationIds(previous => new Set([
      ...previous,
      ...notifications.map(notification => notification.id)
    ]));
  };

  const profilePath = role === 'wholesaler' ? '/wholesaler/settings' : '/retailer/profile';
  const profileActionLabel = role === 'wholesaler' ? 'Account Settings' : 'Profile';
  const roleLabel = role === 'wholesaler' ? 'Wholesaler' : 'Retailer';

  return (
    <div className="pf-topbar">
      <div className="search-box">
        <input placeholder="Search medicines, batches..." />
      </div>
      <div style={{ flex: 1 }} />

      {/* Retailer Cart Quick Icon in Topbar */}
      {role === 'retailer' && (
        <button
          className="notif-btn"
          onClick={() => navigate('/retailer/cart')}
          title="Shopping Cart"
          aria-label={`Open cart${totalCount > 0 ? `, ${totalCount} items` : ''}`}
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

      <div className="topbar-menu-anchor" ref={notificationsRef}>
        <button
          type="button"
          className="notif-btn"
          onClick={toggleNotifications}
          aria-label={`Notifications${unreadNotifications.length ? `, ${unreadNotifications.length} unread` : ''}`}
          aria-expanded={openDropdown === 'notifications'}
          aria-haspopup="true"
        >
          <Bell size={20} />
          {unreadNotifications.length > 0 && (
            <span className="notif-badge">
                {unreadNotifications.length}
            </span>
          )}
        </button>
        {openDropdown === 'notifications' && (
          <div className="topbar-dropdown topbar-notifications-dropdown" role="dialog" aria-label="Notifications">
            <div className="topbar-dropdown-header">
              <strong>Notifications</strong>
              {unreadNotifications.length > 0 && (
                <button type="button" className="topbar-text-button" onClick={markAllNotificationsRead}>
                  Mark all as read
                </button>
              )}
            </div>
            {notificationError && <div className="topbar-dropdown-error" role="alert">{notificationError}</div>}
            {notificationLoading && notifications.length === 0 && (
              <div className="topbar-dropdown-empty" role="status">Loading notifications…</div>
            )}
            {!notificationLoading && !notificationError && notifications.length === 0 && (
              <div className="topbar-dropdown-empty">You’re all caught up.</div>
            )}
            {notifications.length > 0 && (
              <div className="topbar-notification-list">
                {notifications.map(notification => {
                  const isRead = readNotificationIds.has(notification.id);
                  return (
                    <button
                      type="button"
                      key={notification.id}
                      className={`topbar-notification-item${isRead ? ' is-read' : ''}`}
                      onClick={() => markNotificationRead(notification)}
                    >
                      <span className="topbar-notification-dot" aria-hidden="true" />
                      <span>
                        <strong>{notification.title}</strong>
                        <small>{notification.detail}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="topbar-menu-anchor" ref={profileRef}>
        <button
          type="button"
          className="topbar-profile-trigger"
          onClick={() => setOpenDropdown(openDropdown === 'profile' ? null : 'profile')}
          aria-expanded={openDropdown === 'profile'}
          aria-haspopup="true"
        >
          <span className="pf-avatar" aria-hidden="true">{role === 'wholesaler' ? 'W' : 'R'}</span>
          <span className="topbar-role-label">{roleLabel} ▾</span>
        </button>
        {openDropdown === 'profile' && (
          <div className="topbar-dropdown topbar-profile-dropdown" role="dialog" aria-label="User account">
            <div className="topbar-profile-details">
              <strong>{user && user.name ? user.name : `${roleLabel} User`}</strong>
              <small>{user && user.email ? user.email : 'No email available'}</small>
              <span className="topbar-role-badge">{roleLabel}</span>
            </div>
            <div className="topbar-dropdown-divider" />
            <button
              type="button"
              className="topbar-profile-action"
              onClick={() => { setOpenDropdown(null); navigate(profilePath); }}
            >
              {profileActionLabel}
            </button>
            <button
              type="button"
              className="topbar-profile-action is-danger"
              onClick={() => { logout(); setOpenDropdown(null); navigate('/login', { replace: true }); }}
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
