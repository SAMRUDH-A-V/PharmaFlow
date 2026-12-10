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
  const grossProfit = monthlySales.reduce((total, row) => total + (row.grossProfit || 0), 0);
  const netSales = monthlySales.reduce((total, row) => total + (row.netSales || 0), 0);
  const profitMargin = netSales ? Math.round((grossProfit / netSales) * 100) : 0;
  const marginGroups = [
    { title: 'Highest unit margins (MRP − cost)', rows: summary ? summary.topMarginMedicines || [] : [], kind: 'margin' },
    { title: 'Lowest unit margins (MRP − cost)', rows: summary ? summary.lowMarginMedicines || [] : [], kind: 'margin' },
    { title: 'Highest gross profit from sales (all time)', rows: summary ? summary.topProfitMedicines || [] : [], kind: 'sales' }
  ];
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
            <div className="label">Sales Revenue (incl. GST)</div>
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
            <div className="label">Gross Profit</div>
            <div className="value" style={{ color: grossProfit >= 0 ? '#2e7d32' : '#c62828' }}>₹{grossProfit.toLocaleString()}</div>
            <div className="trend" style={{ color: '#666' }}>Net sales less cost of goods sold</div>
          </div>
        </Col>
        <Col xs={6} md={3}>
          <div className="stat-card">
            <div className="label">Gross Margin</div>
            <div className="value" style={{ color: '#f57c00' }}>{profitMargin}%</div>
            <div className="trend" style={{ color: '#666' }}>Gross profit ÷ net sales (excl. GST)</div>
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
              <div className="pf-card-title">Monthly Sales vs Cost of Goods Sold</div>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlySales} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={value => `₹${(value / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(value, name) => [`₹${Number(value).toLocaleString()}`, name]} />
                    <Legend />
                    <Line type="monotone" dataKey="netSales" name="Net sales" isAnimationActive={false} stroke="#1976d2" strokeWidth={3} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="costOfGoodsSold" name="Cost of goods sold" isAnimationActive={false} stroke="#f57c00" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="grossProfit" name="Gross profit" isAnimationActive={false} stroke="#2e7d32" strokeWidth={2} dot={{ r: 3 }} />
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

      {activeTab === 0 && (
        <Row className="g-3 mt-1">
          {marginGroups.map(group => (
            <Col xs={12} lg={6} key={group.title}>
              <div className="pf-card h-100">
                <div className="pf-card-title">{group.title}</div>
                <div className="table-responsive">
                  <table className="pf-table">
                    <thead>
                      <tr>
                        <th>Medicine / batch</th>
                        {group.kind === 'margin'
                          ? <><th>MRP</th><th>Unit cost</th><th>Profit / margin</th></>
                          : <><th>Units</th><th>Gross profit</th></>}
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map((item, index) => (
                        <tr key={`${item._id || item.medicineName}-${index}`}>
                          <td>{item.name || item.medicineName}{item.batchNumber && <div className="small text-muted">Batch {item.batchNumber}</div>}</td>
                          {group.kind === 'margin'
                            ? <><td>₹{Number(item.mrp).toFixed(2)}</td><td>₹{Number(item.unitCost).toFixed(2)}</td><td>₹{Number(item.profitPerUnit).toFixed(2)} / {Number(item.marginPercent).toFixed(2)}%</td></>
                            : <><td>{item.units}</td><td style={{ color: item.grossProfit >= 0 ? '#2e7d32' : '#c62828' }}>₹{Number(item.grossProfit).toFixed(2)}</td></>}
                        </tr>
                      ))}
                      {group.rows.length === 0 && <tr><td colSpan={group.kind === 'margin' ? 4 : 3} className="text-center text-muted py-3">No data available.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </Col>
          ))}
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
