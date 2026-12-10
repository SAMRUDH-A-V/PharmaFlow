import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar, TopBar } from '../components/Layout';

function WholesalerLayout() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar role="wholesaler" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <TopBar role="wholesaler" />
        <div className="pf-page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default WholesalerLayout;
