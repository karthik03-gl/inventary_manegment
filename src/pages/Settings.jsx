import React from 'react';
import { 
  Settings, 
  RefreshCw, 
  Download, 
  Trash2, 
  Monitor, 
  Database, 
  Info,
  Sun,
  Moon
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function SettingsPage() {
  const { 
    products, 
    categories, 
    suppliers, 
    transactions, 
    resetDatabase, 
    theme, 
    toggleTheme,
    showToast 
  } = useInventory();

  // Calculate database stats
  const totalItems = products.length;
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const totalCategories = categories.length;
  const totalSuppliers = suppliers.length;
  const totalTransactions = transactions.length;

  // Export full JSON backup
  const exportFullBackup = () => {
    const backupData = {
      backupDate: new Date().toISOString(),
      products,
      categories,
      suppliers,
      transactions
    };

    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(backupData, null, 2)
    )}`;
    
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', jsonString);
    downloadAnchor.setAttribute('download', `apex_inventory_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);

    showToast('Database backup JSON file generated!', 'success');
  };

  return (
    <div className="page-container" style={{ maxWidth: '800px' }}>
      
      {/* 1. Theme Configuration Card */}
      <div className="glass-card">
        <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Monitor size={18} className="text-primary" style={{ color: 'var(--primary)' }} /> Visual Appearance
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
          Toggle the system-wide visual theme layout and styling.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <div>
            <span style={{ fontSize: '14px', fontWeight: 600, display: 'block' }}>Interface Theme</span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Currently using: <strong>{theme === 'dark' ? 'Dark Premium Glow' : 'Light Clean Slate'}</strong>
            </span>
          </div>

          <button 
            className="btn btn-secondary" 
            onClick={toggleTheme}
            style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
          >
            {theme === 'dark' ? (
              <>
                <Sun size={16} /> Switch to Light
              </>
            ) : (
              <>
                <Moon size={16} /> Switch to Dark
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. Database Status Metrics */}
      <div className="glass-card">
        <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Database size={18} className="text-primary" style={{ color: 'var(--primary)' }} /> Database Summary Metrics
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
          Statistics regarding the local storage relational collections.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '16px' }}>
          <div style={{ background: 'var(--bg-tertiary)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <span style={{ fontSize: '20px', fontWeight: 800, display: 'block', color: 'var(--primary)' }}>{totalItems}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Products</span>
          </div>

          <div style={{ background: 'var(--bg-tertiary)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <span style={{ fontSize: '20px', fontWeight: 800, display: 'block', color: 'var(--purple)' }}>{totalStock}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Units on hand</span>
          </div>

          <div style={{ background: 'var(--bg-tertiary)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <span style={{ fontSize: '20px', fontWeight: 800, display: 'block', color: 'var(--teal)' }}>{totalCategories}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Categories</span>
          </div>

          <div style={{ background: 'var(--bg-tertiary)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <span style={{ fontSize: '20px', fontWeight: 800, display: 'block', color: 'var(--info)' }}>{totalSuppliers}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Suppliers</span>
          </div>

          <div style={{ background: 'var(--bg-tertiary)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
            <span style={{ fontSize: '20px', fontWeight: 800, display: 'block', color: 'var(--success)' }}>{totalTransactions}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Log entries</span>
          </div>
        </div>
      </div>

      {/* 3. Utility Management Actions */}
      <div className="glass-card" style={{ borderLeft: '4px solid var(--danger)' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Trash2 size={18} className="text-danger" style={{ color: 'var(--danger)' }} /> Danger Zone & Administration
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
          Destructive operations regarding client local storage databases.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', gap: '16px' }}>
            <div>
              <span style={{ fontSize: '14px', fontWeight: 600, display: 'block' }}>Backup Database</span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Export catalog, categories, suppliers and ledger logs as a JSON backup.
              </span>
            </div>
            <button 
              className="btn btn-secondary" 
              onClick={exportFullBackup}
              style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
            >
              <Download size={16} /> Backup JSON
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', gap: '16px' }}>
            <div>
              <span style={{ fontSize: '14px', fontWeight: 600, display: 'block' }}>Restore Default Seeds</span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Clear all custom catalog items and logs, seeding mock items.
              </span>
            </div>
            <button 
              className="btn btn-danger" 
              onClick={resetDatabase}
              style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
            >
              <RefreshCw size={16} /> Reset Database
            </button>
          </div>
        </div>
      </div>

      {/* Info footer */}
      <div style={{ display: 'flex', gap: '8px', color: 'var(--text-muted)', fontSize: '12px', alignItems: 'center', justifyContent: 'center', marginTop: '16px' }}>
        <Info size={14} />
        <span>ApexStock Client Database Version 1.0.0. Runs entirely in your browser cache.</span>
      </div>
    </div>
  );
}
