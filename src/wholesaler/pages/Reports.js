import React, { useEffect, useMemo, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend, CartesianGrid
} from 'recharts';
import { apiRequest } from '../../services/api';

const TABS = ['Sales Report', 'Purchase Report', 'Stock Report'];

function Reports() {
  const [activeTab, setActiveTab] = useState(0);
  const [dateRange, setDateRange] = useState('Last 6 Months');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const period = dateRange === 'This Quarter' ? 'quarter' : dateRange === 'This Year' ? 'year' : '6m';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiRequest(`reports/summary?period=${period}`)
      .then(result => {
        if (active) setSummary(result.summary);
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load reports.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [period]);

  const monthlySales = summary ? summary.monthlySales || [] : [];
  const monthlyPurchases = summary ? summary.monthlyPurchases || [] : [];
  const totalRevenue = monthlySales.reduce((total, row) => total + row.sales, 0);
  const totalPurchases = monthlyPurchases.reduce((total, row) => total + row.purchases, 0);
  const netProfit = totalRevenue - totalPurchases;
  const profitMargin = totalRevenue ? Math.round((netProfit / totalRevenue) * 100) : 0;
  const stockStatus = useMemo(() => {
    if (!summary) return [];
    const total = summary.inStockCount + summary.lowStockCount + summary.outOfStockCount;
    return [
      { name: 'In Stock', value: total ? Math.round(summary.inStockCount * 100 / total) : 0, color: '#1976d2' },
      { name: 'Low Stock', value: total ? Math.round(summary.lowStockCount * 100 / total) : 0, color: '#f57c00' },
      { name: 'Out of Stock', value: total ? Math.round(summary.outOfStockCount * 100 / total) : 0, color: '#c62828' }
    ];
  }, [summary]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div className="pf-page-title">Reports &amp; Analytics</div>
          <div className="pf-page-sub">Business performance and inventory analytics from your saved records.</div>
        </div>
        <select
          value={dateRange}
          onChange={e => setDateRange(e.target.value)}
          style={{ border: '1px solid #e0e0e0', borderRadius: 8, padding: '8px 14px', fontSize: '0.87rem', background: '#fff' }}
        >
          {['Last 6 Months', 'This Quarter', 'This Year'].map(range => <option key={range} value={range}>{range}</option>)}
        </select>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && <div className="pf-card text-center">Loading report data…</div>}

      <Row className="g-3 mb-4">
        <Col xs={6} md={3}>
          <div className="stat-card">
            <div className="label">Sales Revenue</div>
            <div className="value" style={{ color: '#1976d2' }}>₹{totalRevenue.toLocaleString()}</div>
            <div className="trend" style={{ color: '#666' }}>{dateRange}</div>
          </div>
        </Col>
        <Col xs={6} md={3}>
          <div className="stat-card">
            <div className="label">Purchase Cost</div>
            <div className="value" style={{ color: '#6a1b9a' }}>₹{totalPurchases.toLocaleString()}</div>
            <div className="trend" style={{ color: '#666' }}>{dateRange}</div>
          </div>
        </Col>
        <Col xs={6} md={3}>
          <div className="stat-card">
            <div className="label">Revenue Less Purchases</div>
            <div className="value" style={{ color: netProfit >= 0 ? '#2e7d32' : '#c62828' }}>₹{netProfit.toLocaleString()}</div>
            <div className="trend" style={{ color: '#666' }}>Excludes operating expenses</div>
          </div>
        </Col>
        <Col xs={6} md={3}>
          <div className="stat-card">
            <div className="label">Revenue Margin</div>
            <div className="value" style={{ color: '#f57c00' }}>{profitMargin}%</div>
            <div className="trend" style={{ color: '#666' }}>Revenue less purchase cost</div>
          </div>
        </Col>
      </Row>

      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        {TABS.map((tab, index) => (
          <button
            key={tab}
            onClick={() => setActiveTab(index)}
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              border: '1.5px solid #e0e0e0',
              background: activeTab === index ? '#1976d2' : '#fff',
              color: activeTab === index ? '#fff' : '#555',
              fontSize: '0.85rem',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 0 && (
        <Row className="g-3">
          <Col xs={12} lg={8}>
            <div className="pf-card" style={{ height: '100%' }}>
              <div className="pf-card-title">Monthly Sales</div>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlySales} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={value => `₹${(value / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={value => [`₹${Number(value).toLocaleString()}`, 'Sales']} />
                    <Line type="monotone" dataKey="sales" isAnimationActive={false} stroke="#1976d2" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Col>
          <Col xs={12} lg={4}>
            <div className="pf-card" style={{ height: '100%' }}>
              <div className="pf-card-title">Top Medicines by Units Sold</div>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary ? summary.topMedicines : []} layout="vertical" margin={{ left: 12, right: 12 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="_id" width={105} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="units" fill="#43a047" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Col>
        </Row>
      )}

      {activeTab === 1 && (
        <div className="pf-card">
          <div className="pf-card-title">Monthly Purchases</div>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyPurchases} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={value => `₹${(value / 1000).toFixed(0)}k`} />
                <Tooltip formatter={value => [`₹${Number(value).toLocaleString()}`, 'Purchases']} />
                <Bar dataKey="purchases" isAnimationActive={false} fill="#0d3b66" radius={[6, 6, 0, 0]} maxBarSize={50} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 2 && (
        <Row className="g-3">
          <Col xs={12} lg={6}>
            <div className="pf-card">
              <div className="pf-card-title">Stock Health Distribution</div>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={stockStatus} dataKey="value" nameKey="name" isAnimationActive={false} outerRadius={105} label={({ name, value }) => `${name}: ${value}%`}>
                      {stockStatus.map(status => <Cell key={status.name} fill={status.color} />)}
                    </Pie>
                    <Legend />
                    <Tooltip formatter={value => [`${value}%`, 'Share']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Col>
          <Col xs={12} lg={6}>
            <div className="pf-card">
              <div className="pf-card-title">Inventory Alerts</div>
              <div className="d-flex justify-content-between border-bottom py-3"><span>Total batches</span><strong>{summary ? summary.medicineCount : 0}</strong></div>
              <div className="d-flex justify-content-between border-bottom py-3"><span>Low stock</span><strong>{summary ? summary.lowStockCount : 0}</strong></div>
              <div className="d-flex justify-content-between border-bottom py-3"><span>Out of stock</span><strong>{summary ? summary.outOfStockCount : 0}</strong></div>
              <div className="d-flex justify-content-between border-bottom py-3"><span>Expiring within 30 days</span><strong>{summary ? summary.expiringSoonCount : 0}</strong></div>
              <div className="d-flex justify-content-between py-3"><span>Expired batches</span><strong>{summary ? summary.expiredCount : 0}</strong></div>
            </div>
          </Col>
        </Row>
      )}
    </div>
  );
}

export default Reports;
