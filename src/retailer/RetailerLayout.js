import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar, TopBar } from '../components/Layout';

function RetailerLayout() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar role="retailer" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <TopBar role="retailer" />
        <div className="pf-page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default RetailerLayout;
