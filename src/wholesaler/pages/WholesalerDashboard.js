import React, { useEffect, useMemo, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, CartesianGrid
} from 'recharts';
import { Package, ShoppingCart, TrendingUp, AlertTriangle, Plus, ShoppingBag, BarChart2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../services/api';

function StatCard({ label, value, sub, color, icon: Icon }) {
  return (
    <div className="stat-card d-flex align-items-center gap-3">
      <div className="icon-box" style={{ background: color + '18' }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <div className="label">{label}</div>
        <div className="value">{value}</div>
        {sub && <div className="trend" style={{ color: color === '#f57c00' ? '#e65100' : '#2e7d32' }}>{sub}</div>}
      </div>
    </div>
  );
}

function WholesalerDashboard() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('reports/summary')
      .then(result => {
        if (active) setSummary(result.summary);
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load dashboard data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const salesChart = summary ? summary.monthlySales || [] : [];
  const stockStatus = useMemo(() => {
    if (!summary) return [];
    const total = summary.inStockCount + summary.lowStockCount + summary.outOfStockCount;
    return [
      { name: 'In Stock', value: total ? Math.round((summary.inStockCount / total) * 100) : 0, color: '#1976d2' },
      { name: 'Low Stock', value: total ? Math.round((summary.lowStockCount / total) * 100) : 0, color: '#f57c00' },
      { name: 'Out of Stock', value: total ? Math.round((summary.outOfStockCount / total) * 100) : 0, color: '#c62828' }
    ];
  }, [summary]);
  const sixMonthSales = salesChart.reduce((total, month) => total + month.sales, 0);
  const sixMonthPurchases = summary ? (summary.monthlyPurchases || []).reduce((total, month) => total + month.purchases, 0) : 0;

  return (
    <div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {/* Welcome Card */}
      <div className="pf-card" style={{ background: '#0d3b66', color: '#fff', marginBottom: 20 }}>
        <Row className="align-items-center">
          <Col md={8}>
            <h4 style={{ fontWeight: 700, margin: 0 }}>Welcome, Wholesaler!</h4>
            <p style={{ margin: '4px 0 0', opacity: 0.85, fontSize: '0.88rem' }}>
              Here is your daily operational summary across medicine inventory, sales and purchases.
            </p>
          </Col>
          <Col md={4} className="text-md-end mt-2 mt-md-0">
            <span style={{ background: 'rgba(255,255,255,0.15)', padding: '5px 14px', borderRadius: 20, fontSize: '0.82rem' }}>
              Date: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </Col>
        </Row>
      </div>

      {/* Stat Cards */}
      <Row className="g-3 mb-4">
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Medicine Batches" value={loading ? '…' : (summary ? summary.medicineCount : 0)} sub="Live inventory" color="#1976d2" icon={Package} />
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Sales (6 Months)" value={`₹${sixMonthSales.toLocaleString()}`} sub={`${summary ? summary.salesCount : 0} lifetime sale records`} color="#2e7d32" icon={ShoppingCart} />
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Purchases (6 Months)" value={`₹${sixMonthPurchases.toLocaleString()}`} sub={`${summary ? summary.purchaseCount : 0} purchase records`} color="#6a1b9a" icon={TrendingUp} />
        </Col>
        <Col xs={12} sm={6} xl={3}>
          <StatCard label="Low Stock Alerts" value={loading ? '…' : (summary ? summary.lowStockCount : 0)} sub={`${summary ? summary.expiringSoonCount : 0} expiring soon`} color="#f57c00" icon={AlertTriangle} />
        </Col>
      </Row>

      {/* Charts Row with animations disabled */}
      <Row className="g-3 mb-4">
        {/* Sales Overview Chart (Fully rendered immediately, no animation) */}
        <Col xs={12} lg={5}>
          <div className="pf-card" style={{ marginBottom: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div className="section-header" style={{ marginBottom: 12 }}>
              <span className="pf-card-title" style={{ marginBottom: 0 }}>Sales Overview</span>
              <span style={{ fontSize: '0.78rem', color: '#1976d2', fontWeight: 600 }}>Last 6 Months</span>
            </div>
            <div style={{ width: '100%', height: 230, flex: 1 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesChart} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={v => [`₹${v.toLocaleString()}`, 'Sales']} />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    isAnimationActive={false}
                    stroke="#1976d2"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#1976d2' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Col>

        {/* Stock Status Doughnut (Fully rendered immediately, no animation) */}
        <Col xs={12} sm={6} lg={3}>
          <div className="pf-card" style={{ marginBottom: 0, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div className="pf-card-title" style={{ width: '100%', marginBottom: 6 }}>Stock Status</div>
            <div style={{ width: '100%', height: 180, position: 'relative' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockStatus}
                    dataKey="value"
                    isAnimationActive={false}
                    innerRadius={50}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {stockStatus.map(status => <Cell key={status.name} fill={status.color} />)}
                  </Pie>
                  <Tooltip formatter={v => [`${v}%`, 'Ratio']} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '1.2rem', color: '#0d3b66' }}>{summary ? summary.inStockCount : 0}</div>
                <div style={{ fontSize: '0.7rem', color: '#666' }}>In Stock</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', fontSize: '0.78rem', color: '#555', marginTop: 4 }}>
              <span><span style={{ color: '#1976d2' }}>●</span> In Stock</span>
              <span><span style={{ color: '#f57c00' }}>●</span> Low</span>
              <span><span style={{ color: '#c62828' }}>●</span> Out</span>
            </div>
          </div>
        </Col>

        {/* Top Selling List */}
        <Col xs={12} sm={6} lg={4}>
          <div className="pf-card" style={{ marginBottom: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div className="section-header" style={{ marginBottom: 8 }}>
              <span className="pf-card-title" style={{ marginBottom: 0 }}>Top Selling Medicines</span>
              <span style={{ fontSize: '0.78rem', color: '#1976d2', cursor: 'pointer', fontWeight: 600 }} onClick={() => navigate('/wholesaler/inventory')}>
                View All →
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-around', flex: 1 }}>
              {(summary ? summary.topMedicines : []).map((m, i) => (
                <div key={m._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: i < summary.topMedicines.length - 1 ? '1px solid #f0f0f0' : 'none' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{m._id}</div>
                    <div style={{ color: '#888', fontSize: '0.75rem' }}>{m.units.toLocaleString()} units sold</div>
                  </div>
                  <div style={{ background: '#e3f2fd', color: '#1976d2', borderRadius: 6, padding: '2px 8px', fontSize: '0.75rem', fontWeight: 600 }}>
                    #{i + 1}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Col>
      </Row>

      {/* Quick Actions + Recent Transactions */}
      <Row className="g-3">
        <Col xs={12} lg={4}>
          <div className="pf-card" style={{ marginBottom: 0, height: '100%' }}>
            <div className="pf-card-title">Quick Actions</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button className="quick-action-btn" onClick={() => navigate('/wholesaler/inventory')}>
                <Plus size={16} /> Add Medicine Record
              </button>
              <button className="quick-action-btn" onClick={() => navigate('/wholesaler/purchases')}>
                <ShoppingBag size={16} /> Record Purchase
              </button>
              <button className="quick-action-btn" onClick={() => navigate('/wholesaler/sales')}>
                <ShoppingCart size={16} /> Create Sales Bill
              </button>
              <button className="quick-action-btn" onClick={() => navigate('/wholesaler/reports')}>
                <BarChart2 size={16} /> View Reports & Analytics
              </button>
            </div>
          </div>
        </Col>
        <Col xs={12} lg={8}>
          <div className="pf-card" style={{ marginBottom: 0 }}>
            <div className="section-header">
              <span className="pf-card-title" style={{ marginBottom: 0 }}>Recent Activity</span>
              <span style={{ fontSize: '0.78rem', color: '#666' }}>Latest 5 entries</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="pf-table">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Type</th>
                    <th>Quantity</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary ? summary.recentActivity : []).map(activity => (
                    <tr key={activity.id}>
                      <td style={{ fontWeight: 600 }}>{activity.medicine || '—'}</td>
                      <td><span className={activity.type === 'Sale' ? 'badge-instock' : 'badge-lowstock'}>{activity.type}</span></td>
                      <td>{activity.quantity} units</td>
                      <td style={{ fontWeight: 600 }}>₹{Number(activity.amount).toLocaleString()}</td>
                      <td>{new Date(activity.date).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {!loading && summary && summary.recentActivity.length === 0 && (
                    <tr><td colSpan={5} className="text-center text-muted py-4">No sales or purchases recorded yet.</td></tr>
                  )}
                  {loading && <tr><td colSpan={5} className="text-center text-muted py-4">Loading recent activity…</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default WholesalerDashboard;
