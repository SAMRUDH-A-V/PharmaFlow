import React, { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { medicineFromApi } from '../../services/domain';

function formatFullDate(dateStr) {
  if (!dateStr) return 'N/A';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    }
  }
  return dateStr;
}

function daysUntilExpiry(expiryStr) {
  if (!expiryStr) return 0;
  const parts = expiryStr.split('-').map(Number);
  const year = parts[0];
  const month = parts[1] || 1;
  const day = parts[2] || 1;
  const expiry = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((expiry - today) / (1000 * 60 * 60 * 24));
}

function getExpiryBadge(days, isExpired) {
  if (isExpired || days < 0) return <span className="badge-expired">Expired</span>;
  if (days < 30) return <span className="badge-warn">Near Expiry</span>;
  return <span className="badge-safe">Safe</span>;
}

function BatchTracker() {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('medicines')
      .then(result => {
        if (active) setMedicines((result.medicines || []).map(medicineFromApi));
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load batch records.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const data = medicines.map(m => ({
    ...m,
    days: daysUntilExpiry(m.expiry),
    fullExpiry: formatFullDate(m.expiry)
  })).filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.batch.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All'
      || (filter === 'Expired' && (m.isExpired || m.days < 0))
      || (filter === 'Near Expiry' && !m.isExpired && m.days >= 0 && m.days < 30)
      || (filter === 'Safe' && !m.isExpired && m.days >= 30);
    return matchSearch && matchFilter;
  });

  const expiredCount = medicines.filter(m => m.isExpired || daysUntilExpiry(m.expiry) < 0).length;
  const nearCount = medicines.filter(m => {
    const d = daysUntilExpiry(m.expiry);
    return !m.isExpired && d >= 0 && d < 30;
  }).length;
  const safeCount = medicines.length - expiredCount - nearCount;

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8,"
      + "Medicine,Category,Batch,Expiry Date,Days Left,Stock,Status\n"
      + data.map(m => `"${m.name}","${m.category}","${m.batch}","${m.fullExpiry}",${m.isExpired ? '0' : m.days},${m.stock},"${m.isExpired || m.days < 0 ? 'Expired' : m.days < 30 ? 'Near Expiry' : 'Safe'}"`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "expiry_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div className="pf-page-title">Batch & Expiry Tracker</div>
          <div className="pf-page-sub">Monitor medicine batches nearing expiration with complete expiry dates.</div>
        </div>
        <button className="btn-pf-outline" onClick={handleExport}>
          <Download size={15} /> Export CSV
        </button>
      </div>

      {/* Alert summary cards */}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div style={{ display: 'flex', gap: 14, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ background: '#ffebee', borderRadius: 10, padding: '14px 20px', flex: 1, minWidth: 160, border: '1px solid #ffcdd2' }}>
          <div style={{ color: '#c62828', fontWeight: 700, fontSize: '1.5rem' }}>{expiredCount}</div>
          <div style={{ color: '#c62828', fontSize: '0.85rem', fontWeight: 600 }}>Expired Batches</div>
        </div>
        <div style={{ background: '#fff8e1', borderRadius: 10, padding: '14px 20px', flex: 1, minWidth: 160, border: '1px solid #ffe082' }}>
          <div style={{ color: '#f57c00', fontWeight: 700, fontSize: '1.5rem' }}>{nearCount}</div>
          <div style={{ color: '#f57c00', fontSize: '0.85rem', fontWeight: 600 }}>Expiring in 30 Days</div>
        </div>
        <div style={{ background: '#e8f5e9', borderRadius: 10, padding: '14px 20px', flex: 1, minWidth: 160, border: '1px solid #c8e6c9' }}>
          <div style={{ color: '#2e7d32', fontWeight: 700, fontSize: '1.5rem' }}>{safeCount}</div>
          <div style={{ color: '#2e7d32', fontSize: '0.85rem', fontWeight: 600 }}>Safe Batches</div>
        </div>
      </div>

      <div className="pf-card">
        <div className="search-row">
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
            <input
              placeholder="Search by medicine or batch..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 32, border: '1px solid #e0e0e0', borderRadius: 8, padding: '8px 14px 8px 32px', width: '100%', fontSize: '0.87rem' }}
            />
          </div>
          {['All', 'Expired', 'Near Expiry', 'Safe'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                border: '1.5px solid #e0e0e0',
                background: filter === f ? '#1976d2' : '#fff',
                color: filter === f ? '#fff' : '#555',
                fontSize: '0.83rem',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              {f}
            </button>
          ))}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="pf-table">
            <thead>
              <tr>
                <th>Medicine Name</th>
                <th>Category</th>
                <th>Batch No.</th>
                <th>Full Expiry Date</th>
                <th>Days Remaining</th>
                <th>Units in Stock</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {!loading && data.map(m => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 600 }}>{m.name}</td>
                  <td>{m.category}</td>
                  <td><code style={{ background: '#f4f7fb', padding: '2px 6px', borderRadius: 4 }}>{m.batch}</code></td>
                  <td style={{ fontWeight: 500 }}>{m.fullExpiry}</td>
                  <td>
                    <span style={{ fontWeight: 600, color: m.isExpired || m.days < 0 ? '#c62828' : m.days < 30 ? '#f57c00' : '#2e7d32' }}>
                    {m.isExpired ? 'Expired' : m.days < 0 ? `${Math.abs(m.days)} days ago` : `${m.days} days`}
                    </span>
                  </td>
                  <td>{m.stock}</td>
                  <td>{getExpiryBadge(m.days, m.isExpired)}</td>
                </tr>
              ))}
              {loading && <tr><td colSpan={7} className="text-center text-muted py-4">Loading batches…</td></tr>}
              {!loading && data.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#888', padding: 24 }}>
                    No batch records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default BatchTracker;
