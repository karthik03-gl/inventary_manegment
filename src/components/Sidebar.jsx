import React from 'react';
import { 
  LayoutDashboard, 
  Package, 
  Tags, 
  Truck, 
  History, 
  Settings as SettingsIcon,
  ChevronLeft, 
  ChevronRight,
  Warehouse,
  X
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Sidebar({ activePage, setActivePage, collapsed, setCollapsed, mobileSidebarOpen, setMobileSidebarOpen }) {
  const { products } = useInventory();
  
  // Calculate low stock warnings count for badge
  const lowStockCount = products.filter(p => p.stock <= p.threshold).length;

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package, badge: lowStockCount > 0 ? lowStockCount : null },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'suppliers', label: 'Suppliers', icon: Truck },
    { id: 'history', label: 'History Ledger', icon: History },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileSidebarOpen ? 'open' : ''}`}>
      <div className="sidebar-logo">
        <Warehouse size={28} className="text-primary" style={{ color: 'var(--primary)' }} />
        <h1>ApexStock</h1>
        <button 
          className="mobile-close-btn"
          onClick={() => setMobileSidebarOpen(false)}
          title="Close Menu"
        >
          <X size={20} />
        </button>
      </div>
      
      <ul className="sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <li 
              key={item.id}
              className={`menu-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => {
                setActivePage(item.id);
                setMobileSidebarOpen(false);
              }}
              title={item.label}
            >
              <Icon size={20} />
              <span>{item.label}</span>
              {item.badge && !collapsed && (
                <span 
                  className="badge-tag" 
                  style={{ 
                    marginLeft: 'auto', 
                    background: 'var(--danger-light)', 
                    color: 'var(--danger)',
                    padding: '2px 6px',
                    fontSize: '10px'
                  }}
                >
                  {item.badge}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      <div 
        style={{
          padding: '16px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: collapsed ? 'center' : 'flex-end'
        }}
      >
        <button 
          className="action-btn"
          onClick={() => setCollapsed(!collapsed)}
          style={{ width: '32px', height: '32px' }}
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </div>
  );
}
