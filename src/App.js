import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import WholesalerLayout from './wholesaler/WholesalerLayout';
import RetailerLayout from './retailer/RetailerLayout';
import { RoleProvider, useRole } from './contexts/RoleContext';
import { CartProvider } from './contexts/CartContext';
import { OrderProvider } from './contexts/OrderContext';

// Wholesaler pages
import WholesalerDashboard from './wholesaler/pages/WholesalerDashboard';
import Inventory from './wholesaler/pages/Inventory';
import BatchTracker from './wholesaler/pages/BatchTracker';
import Purchases from './wholesaler/pages/Purchases';
import Sales from './wholesaler/pages/Sales';
import Suppliers from './wholesaler/pages/Suppliers';
import RetailerManagement from './wholesaler/pages/RetailerManagement';
import Reports from './wholesaler/pages/Reports';
import Settings from './wholesaler/pages/Settings';
import WholesalerOrders from './wholesaler/pages/WholesalerOrders';
import AIChatBot from './wholesaler/pages/AIChatBot';

// Retailer pages
import RetailerDashboard from './retailer/pages/RetailerDashboard';
import BrowseMedicines from './retailer/pages/BrowseMedicines';
import Cart from './retailer/pages/Cart';
import MyOrders from './retailer/pages/MyOrders';
import OrderHistory from './retailer/pages/OrderHistory';
import Profile from './retailer/pages/Profile';
import AIRetailerChat from './retailer/pages/AIRetailerChat';

function RequireRole({ children, allowedRoles }) {
  const { role, token } = useRole();
  if (!role || !token) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(role)) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  const { isAuthLoading } = useRole();
  if (isAuthLoading) {
    return <div className="d-flex min-vh-100 align-items-center justify-content-center">Checking session…</div>;
  }

  return (
    <Router>
          <Routes>
            <Route path="/login" element={<Login />} />

            {/* Wholesaler routes */}
            <Route
              path="/wholesaler/*"
              element={
                <RequireRole allowedRoles={["wholesaler"]}>
                  <WholesalerLayout />
                </RequireRole>
              }
            >
              <Route index element={<WholesalerDashboard />} />
              <Route path="dashboard" element={<WholesalerDashboard />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="batch" element={<BatchTracker />} />
              <Route path="purchases" element={<Purchases />} />
              <Route path="sales" element={<Sales />} />
              <Route path="suppliers" element={<Suppliers />} />
              <Route path="retailers" element={<RetailerManagement />} />
              <Route path="orders" element={<WholesalerOrders />} />
              <Route path="reports" element={<Reports />} />
              <Route path="ai-assistant" element={<AIChatBot />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="dashboard" replace />} />
            </Route>

            {/* Retailer routes */}
            <Route
              path="/retailer/*"
              element={
                <RequireRole allowedRoles={["retailer"]}>
                  <RetailerLayout />
                </RequireRole>
              }
            >
              <Route index element={<RetailerDashboard />} />
              <Route path="dashboard" element={<RetailerDashboard />} />
              <Route path="browse" element={<BrowseMedicines />} />
              <Route path="cart" element={<Cart />} />
              <Route path="orders" element={<MyOrders />} />
              <Route path="history" element={<OrderHistory />} />
              <Route path="profile" element={<Profile />} />
              <Route path="ai-assistant" element={<AIRetailerChat />} />
              <Route path="*" element={<Navigate to="dashboard" replace />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
    </Router>
  );
}

function App() {
  return (
    <RoleProvider>
      <CartProvider>
        <OrderProvider>
          <AppRoutes />
        </OrderProvider>
      </CartProvider>
    </RoleProvider>
  );
}

export default App;
