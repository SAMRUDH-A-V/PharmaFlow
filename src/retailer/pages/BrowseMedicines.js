import React, { useEffect, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import { Search, ShoppingCart, Check } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import { medicineFromApi } from '../../services/domain';

const CATEGORIES = ['All', 'Analgesic', 'Antibiotic', 'Antihistamine', 'Supplement', 'Gastric', 'Diabetic', 'Cardiac', 'Respiratory'];

function BrowseMedicines() {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addItem, totalCount } = useCart();
  const [added, setAdded] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    apiRequest('medicines')
      .then(result => {
        if (active) setMedicines((result.medicines || []).map(medicineFromApi));
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Could not load medicines.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = medicines.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) ||
                        (m.genericName || '').toLowerCase().includes(search.toLowerCase()) ||
                        (m.category || '').toLowerCase().includes(search.toLowerCase()) ||
                        (m.batchNumber || '').toLowerCase().includes(search.toLowerCase()) ||
                        (m.barcode || '').toLowerCase().includes(search.toLowerCase());
    const matchCat = cat === 'All' || m.category === cat;
    return matchSearch && matchCat;
  });

  const handleAdd = (m) => {
    addItem({
      ...m,
      qty: 1
    });
    setAdded(prev => ({ ...prev, [m.id]: true }));
    setTimeout(() => {
      setAdded(prev => ({ ...prev, [m.id]: false }));
    }, 1500);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div className="pf-page-title">Browse Medicines</div>
          <div className="pf-page-sub">Explore available wholesale medicines, current stock, and wholesale pricing.</div>
        </div>
        <button
          className="btn-pf-outline"
          onClick={() => navigate('/retailer/cart')}
          style={{ position: 'relative' }}
        >
          <ShoppingCart size={16} /> View Cart
          {totalCount > 0 && (
            <span
              style={{
                background: '#1976d2',
                color: '#fff',
                fontSize: '0.72rem',
                padding: '2px 7px',
                borderRadius: '10px',
                marginLeft: 4,
                fontWeight: 700
              }}
            >
              {totalCount}
            </span>
          )}
        </button>
      </div>

      {/* Search Bar */}
      <div style={{ position: 'relative', marginBottom: 16 }}>
        <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by medicine, category, batch, or barcode..."
          style={{ width: '100%', border: '1px solid #e0e0e0', borderRadius: 10, padding: '10px 14px 10px 40px', fontSize: '0.9rem', outline: 'none', background: '#fff' }}
        />
      </div>

      {/* Category Chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {CATEGORIES.map(c => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={'cat-chip' + (cat === c ? ' active' : '')}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Medicine Grid */}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && <div className="pf-card text-center">Loading medicines…</div>}
      <Row className="g-3">
        {!loading && filtered.map(m => {
          const isAdded = added[m.id];
          const isExpired = m.isExpired;
          const isUnavailable = isExpired || m.stock <= 0;
          return (
            <Col xs={12} sm={6} md={4} xl={3} key={m.id}>
              <div className="med-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ width: 44, height: 44, background: '#e3f2fd', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', marginBottom: 8 }}>
                      💊
                    </div>
                    <span className={isExpired || m.stock <= 0 ? 'badge-outstock' : m.stock <= (m.minStockLevel || 10) ? 'badge-lowstock' : 'badge-instock'}>
                      {isExpired ? 'Expired / Unavailable' : m.stock <= 0 ? 'Out of Stock' : m.stock <= (m.minStockLevel || 10) ? 'Low Stock' : 'In Stock'}
                    </span>
                  </div>

                  <div className="med-card-name">{m.name}</div>
                  <div className="med-card-cat" style={{ marginBottom: 8 }}>
                    {m.category} · Batch {m.batch}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
                    <div className="med-card-price">₹{m.sellingPrice || m.price}</div>
                    <div style={{ fontSize: '0.75rem', color: '#666' }}>per strip</div>
                  </div>

                  <div style={{ fontSize: '0.78rem', color: '#777', marginTop: 4 }}>
                    Available: <strong>{m.stock} units</strong>
                  </div>
                </div>

                <button
                  className="btn-pf-primary"
                  style={{
                    width: '100%',
                    justifyContent: 'center',
                    marginTop: 12,
                    background: isAdded ? '#2e7d32' : isUnavailable ? '#ccc' : '#1976d2',
                    cursor: isUnavailable ? 'not-allowed' : 'pointer'
                  }}
                  onClick={() => handleAdd(m)}
                  disabled={isUnavailable}
                >
                  {isAdded ? (
                    <><Check size={15} /> Added to Cart</>
                  ) : isUnavailable ? (
                    isExpired ? 'Expired / Unavailable' : 'Out of Stock'
                  ) : (
                    '+ Add to Cart'
                  )}
                </button>
              </div>
            </Col>
          );
        })}

        {!loading && filtered.length === 0 && (
          <Col xs={12}>
            <div className="pf-card" style={{ textAlign: 'center', color: '#888', padding: 40 }}>
              No medicines found matching "{search}" in category "{cat}".
            </div>
          </Col>
        )}
      </Row>
    </div>
  );
}

export default BrowseMedicines;
