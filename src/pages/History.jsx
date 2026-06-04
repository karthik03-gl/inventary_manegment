import React, { useState } from 'react';
import { 
  History, 
  ArrowUpRight, 
  ArrowDownRight, 
  RefreshCw, 
  Download, 
  Search, 
  Filter,
  FileSpreadsheet
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function HistoryPage() {
  const { transactions, showToast } = useInventory();
  const [filterType, setFilterType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Filtering transactions
  const filteredTransactions = React.useMemo(() => {
    let result = [...transactions];

    if (filterType !== 'All') {
      result = result.filter(t => t.type === filterType);
    }

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter(t => 
        t.productName.toLowerCase().includes(q) || 
        t.sku.toLowerCase().includes(q) ||
        t.reason.toLowerCase().includes(q) ||
        (t.notes && t.notes.toLowerCase().includes(q))
      );
    }

    return result;
  }, [transactions, filterType, searchQuery]);

  // Export to CSV Function
  const exportLedgerToCSV = () => {
    if (transactions.length === 0) {
      showToast('No ledger transactions available to export!', 'warning');
      return;
    }

    const headers = ['Transaction ID', 'Timestamp', 'Product Name', 'SKU', 'Type', 'Quantity', 'Reason Code', 'Journal Notes'];
    
    const rows = transactions.map(t => [
      t.id,
      new Date(t.date).toISOString(),
      t.productName,
      t.sku,
      t.type,
      t.quantity,
      t.reason,
      t.notes || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.map(val => `"${val.toString().replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    // Safe browser download trigger
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `apex_stock_ledger_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Stock ledger report downloaded successfully!', 'success');
  };

  const getTransactionIcon = (type) => {
    if (type === 'Stock In') {
      return (
        <div style={{ background: 'var(--success-light)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%' }}>
          <ArrowUpRight size={16} />
        </div>
      );
    }
    if (type === 'Stock Out') {
      return (
        <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%' }}>
          <ArrowDownRight size={16} />
        </div>
      );
    }
    return (
      <div style={{ background: 'var(--info-light)', color: 'var(--info)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%' }}>
        <RefreshCw size={16} />
      </div>
    );
  };

  return (
    <div className="page-container">
      {/* Search and Filters toolbar */}
      <div className="toolbar">
        <div className="toolbar-filters">
          <div className="toolbar-search">
            <Search size={16} className="text-muted" style={{ color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Filter by SKU or name..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select 
            className="select-filter"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="All">All Operations</option>
            <option value="Stock In">Stock In</option>
            <option value="Stock Out">Stock Out</option>
            <option value="Adjustment">Adjustment / Corrections</option>
          </select>
        </div>

        <button className="btn btn-secondary" onClick={exportLedgerToCSV} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Download size={16} /> Export CSV Report
        </button>
      </div>

      {/* Ledger Log Table */}
      <div className="glass-card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>Type</th>
                <th>Timestamp</th>
                <th>Product Name</th>
                <th>SKU</th>
                <th style={{ textAlign: 'right' }}>Qty Shift</th>
                <th>Reason</th>
                <th>Operator Notes</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '48px 0' }}>
                    <div className="empty-state">
                      <History size={40} className="empty-state-icon" />
                      <h3>No transaction logs</h3>
                      <p>Inventory adjustments, procurements, and sales will appear here once registered.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((log) => {
                  const isStockIn = log.type === 'Stock In';
                  const isStockOut = log.type === 'Stock Out';
                  return (
                    <tr key={log.id}>
                      <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                        {getTransactionIcon(log.type)}
                      </td>
                      <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        {new Date(log.date).toLocaleDateString()} at{' '}
                        {new Date(log.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td style={{ fontWeight: '600' }}>{log.productName}</td>
                      <td style={{ fontFamily: 'monospace', color: 'var(--primary)' }}>{log.sku}</td>
                      <td style={{ 
                        textAlign: 'right', 
                        fontWeight: '750', 
                        color: isStockIn ? 'var(--success)' : isStockOut ? 'var(--danger)' : 'var(--info)'
                      }}>
                        {isStockIn ? '+' : isStockOut ? '-' : ''}{Math.abs(log.quantity)}
                      </td>
                      <td>
                        <span className="badge-tag" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
                          {log.reason}
                        </span>
                      </td>
                      <td style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '240px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }} title={log.notes}>
                        {log.notes || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile-only Timeline view */}
      <div className="log-timeline mobile-only" style={{ padding: '4px' }}>
        {filteredTransactions.length === 0 ? (
          <div className="glass-card empty-state">
            <History size={40} className="empty-state-icon" />
            <h3>No transaction logs</h3>
            <p>Inventory adjustments, procurements, and sales will appear here once registered.</p>
          </div>
        ) : (
          filteredTransactions.map((log) => {
            const isStockIn = log.type === 'Stock In';
            const isStockOut = log.type === 'Stock Out';
            return (
              <div key={log.id} className="glass-card log-item" style={{ borderRadius: 'var(--radius-md)', padding: '16px', display: 'flex', gap: '16px', marginBottom: '10px' }}>
                <div style={{ flexShrink: 0 }}>
                  {getTransactionIcon(log.type)}
                </div>
                <div className="log-details" style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: 0 }}>
                  <div className="log-text" style={{ fontSize: '14px', wordBreak: 'break-word' }}>
                    <strong>{log.productName}</strong> <span style={{ fontFamily: 'monospace', color: 'var(--primary)', fontSize: '11px', display: 'block', margin: '2px 0' }}>SKU: {log.sku}</span>
                    <span style={{ 
                      fontWeight: 700, 
                      color: isStockIn ? 'var(--success)' : isStockOut ? 'var(--danger)' : 'var(--info)'
                    }}>
                      {isStockIn ? '+' : isStockOut ? '-' : ''}{Math.abs(log.quantity)} units
                    </span>
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', borderTop: '1px solid var(--border-color)', paddingTop: '6px' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Reason: </span>
                      <span className="badge-tag" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', padding: '2px 8px', fontSize: '10px' }}>{log.reason}</span>
                    </div>
                    {log.notes && (
                      <div style={{ wordBreak: 'break-word' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Note: </span>
                        <span>{log.notes}</span>
                      </div>
                    )}
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {new Date(log.date).toLocaleDateString()} at{' '}
                      {new Date(log.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
