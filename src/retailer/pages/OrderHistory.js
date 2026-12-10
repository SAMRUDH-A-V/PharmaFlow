import React, { useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useOrders } from '../../contexts/OrderContext';

function OrderHistory() {
  const { orders, loading, error } = useOrders();
  const [search, setSearch] = useState('');

  const filtered = orders.filter(o =>
    (o.id && o.id.toLowerCase().includes(search.toLowerCase())) ||
    (o.medicine && o.medicine.toLowerCase().includes(search.toLowerCase()))
  );

  const printInvoice = order => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }
    printWindow.opener = null;
    const escapeHtml = value => String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    const rows = order.items.map(item => (
      `<tr><td>${escapeHtml(item.name)}</td><td>${item.qty}</td><td>₹${Number(item.price).toFixed(2)}</td><td>₹${(Number(item.price) * Number(item.qty)).toFixed(2)}</td></tr>`
    )).join('');
    printWindow.document.write(`<!doctype html><html><head><title>Invoice ${escapeHtml(order.id)}</title><style>body{font:14px Arial,sans-serif;max-width:760px;margin:40px auto;color:#222}h1{color:#0d3b66}table{width:100%;border-collapse:collapse;margin:24px 0}th,td{text-align:left;padding:10px;border-bottom:1px solid #ddd}.total{text-align:right;font-size:18px;font-weight:bold}</style></head><body><h1>PharmaFlow Order Invoice</h1><p><strong>Order:</strong> ${escapeHtml(order.id)}<br><strong>Date:</strong> ${escapeHtml(order.date)}<br><strong>Status:</strong> ${escapeHtml(order.status)}</p><table><thead><tr><th>Medicine</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table><p class="total">Total: ₹${Number(order.total || 0).toFixed(2)}</p></body></html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8,"
      + "Order ID,Medicine Items,Quantity,Total Amount,Order Date,Status\n"
      + filtered.map(o => `"${String(o.id).replace(/"/g, '""')}","${String(o.medicine).replace(/"/g, '""')}",${o.qty},${o.total},"${o.date}","${o.status}"`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "retailer_order_history.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div className="pf-page-title">Order History & Invoices</div>
          <div className="pf-page-sub">Archive of all past wholesale purchase transactions, items and tax details.</div>
        </div>
        <button className="btn-pf-outline" onClick={handleExport}>
          <Download size={15} /> Export Statement
        </button>
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && <div className="pf-card text-center">Loading order history…</div>}

      <div className="pf-card">
        <div className="section-header" style={{ marginBottom: 14 }}>
          <span className="pf-card-title" style={{ marginBottom: 0 }}>Completed & Archived Orders</span>
          <div style={{ position: 'relative', width: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
            <input
              type="text"
              placeholder="Search by ID or item..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', paddingLeft: 30, paddingRight: 10, paddingTop: 6, paddingBottom: 6, fontSize: '0.83rem', border: '1px solid #e0e0e0', borderRadius: 8 }}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="pf-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Purchased Medicine Details</th>
                <th>Quantity</th>
                <th>Total Paid (₹)</th>
                <th>Transaction Date</th>
                <th>Delivery Status</th>
                <th>Invoice</th>
              </tr>
            </thead>
            <tbody>
              {!loading && filtered.map(o => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 700, color: '#1976d2' }}>{o.id}</td>
                  <td style={{ fontWeight: 500 }}>{o.medicine}</td>
                  <td>{o.qty} units</td>
                  <td style={{ fontWeight: 700, color: '#0d3b66' }}>₹{o.total}</td>
                  <td>{o.date}</td>
                  <td>
                    <span className={o.status === 'Delivered' ? 'badge-delivered' : o.status === 'Dispatched' ? 'badge-shipped' : o.status === 'Cancelled' ? 'badge-outstock' : o.status === 'Approved' ? 'badge-instock' : 'badge-pending'}>
                      {o.status}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-link btn-sm p-0" type="button" onClick={() => printInvoice(o)} aria-label={`Print invoice for ${o.id}`}>
                      Print / Save PDF
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#888', padding: 24 }}>
                    No order history matched your search.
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

export default OrderHistory;
