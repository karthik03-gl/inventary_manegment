import React, { useState } from 'react';
import { Sun, Moon, Bell, Search, AlertTriangle, X, LogOut, Menu } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Header({ activePage, searchTerm, setSearchTerm, mobileSidebarOpen, setMobileSidebarOpen }) {
  const { theme, toggleTheme, products, currentUser, logoutUser } = useInventory();
  const [showNotifications, setShowNotifications] = useState(false);

  // Capitalize active page name
  const pageTitle = activePage.charAt(0).toUpperCase() + activePage.slice(1).replace('-', ' ');

  // Get low stock and out of stock products
  const alertProducts = products.filter(p => p.stock <= p.threshold);

  // Dynamic initials helper
  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <header className="header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button 
          className="mobile-toggle-btn"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          title="Toggle Menu"
        >
          <Menu size={20} />
        </button>
        <h2 style={{ fontSize: '22px', fontWeight: 700 }}>{pageTitle}</h2>
      </div>

      <div className="header-search">
        <Search size={18} className="text-muted" style={{ color: 'var(--text-muted)' }} />
        <input 
          type="text" 
          placeholder="Global catalog SKU or name..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button 
            onClick={() => setSearchTerm('')} 
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="header-actions">
        {/* Theme Toggle */}
        <button 
          className="action-btn" 
          onClick={toggleTheme}
          title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications Panel */}
        <div style={{ position: 'relative' }}>
          <button 
            className="action-btn" 
            onClick={() => setShowNotifications(!showNotifications)}
            title="System Alerts"
          >
            <Bell size={18} />
            {alertProducts.length > 0 && <span className="badge">{alertProducts.length}</span>}
          </button>

          {showNotifications && (
            <div 
              className="glass-card"
              style={{
                position: 'absolute',
                top: '50px',
                right: '0',
                width: '320px',
                zIndex: 500,
                padding: '16px',
                maxHeight: '400px',
                overflowY: 'auto',
                boxShadow: 'var(--shadow-card)',
                background: 'var(--bg-secondary)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: '700' }}>Stock Alerts ({alertProducts.length})</h4>
                <button 
                  onClick={() => setShowNotifications(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  <X size={14} />
                </button>
              </div>

              {alertProducts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                  All catalog items healthy. No stock alerts.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {alertProducts.map(product => (
                    <div 
                      key={product.id}
                      style={{ 
                        display: 'flex', 
                        gap: '10px', 
                        padding: '8px', 
                        borderRadius: 'var(--radius-sm)', 
                        background: 'var(--bg-tertiary)',
                        borderLeft: `3px solid ${product.stock === 0 ? 'var(--danger)' : 'var(--warning)'}`
                      }}
                    >
                      <AlertTriangle 
                        size={16} 
                        style={{ color: product.stock === 0 ? 'var(--danger)' : 'var(--warning)', flexShrink: 0, marginTop: '2px' }} 
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)' }}>{product.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          SKU: {product.sku} | Stock: <span style={{ fontWeight: '750', color: product.stock === 0 ? 'var(--danger)' : 'var(--warning)' }}>{product.stock}</span> (Limit: {product.threshold})
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile */}
        {currentUser && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="user-profile">
              <div className="avatar">{getInitials(currentUser.username)}</div>
              <div className="user-info" style={{ display: 'flex', flexDirection: 'column' }}>
                <span className="name" style={{ maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {currentUser.username}
                </span>
                <span className="role">{currentUser.role}</span>
              </div>
            </div>

            {/* Logout Trigger */}
            <button 
              className="action-btn"
              onClick={logoutUser}
              title="Terminate Session (Logout)"
              style={{ width: '36px', height: '36px', border: 'none', background: 'var(--bg-tertiary)' }}
            >
              <LogOut size={16} style={{ color: 'var(--danger)' }} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
