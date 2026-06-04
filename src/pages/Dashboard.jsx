import React, { useState } from 'react';
import { 
  TrendingUp, 
  Package, 
  AlertTriangle, 
  DollarSign, 
  Plus, 
  Minus, 
  ArrowUpRight, 
  ArrowDownRight,
  RefreshCw,
  ShoppingBag
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend,
  BarChart,
  Bar
} from 'recharts';

export default function Dashboard({ setActivePage }) {
  const { products, transactions, adjustStock, formatCurrency } = useInventory();
  const [restockProduct, setRestockProduct] = useState(null);
  const [restockAmount, setRestockAmount] = useState('');

  // 1. KPI Calculations
  const totalProducts = products.length;
  const totalValuation = products.reduce((sum, p) => sum + (p.price * p.stock), 0);
  const lowStockCount = products.filter(p => p.stock <= p.threshold && p.stock > 0).length;
  const outOfStockCount = products.filter(p => p.stock === 0).length;

  // 2. Chart Color Palettes
  const COLORS = [
    'var(--primary)', 
    'var(--purple)', 
    'var(--teal)', 
    'var(--info)', 
    'var(--warning)', 
    'var(--success)'
  ];

  // 3. Aggregations for Recharts
  // Category Valuation
  const categoryValData = React.useMemo(() => {
    const dataObj = {};
    products.forEach(p => {
      const val = p.price * p.stock;
      if (dataObj[p.category]) {
        dataObj[p.category] += val;
      } else {
        dataObj[p.category] = val;
      }
    });
    return Object.keys(dataObj).map(cat => ({
      name: cat,
      value: Math.round(dataObj[cat])
    })).filter(item => item.value > 0);
  }, [products]);

  // Stock Movement Trends (Last 7 Days)
  const movementTrendData = React.useMemo(() => {
    const days = {};
    // Generate dates for last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      days[dateStr] = { date: label, 'Stock In': 0, 'Stock Out': 0 };
    }

    transactions.forEach(t => {
      const dateStr = t.date.split('T')[0];
      if (days[dateStr]) {
        if (t.type === 'Stock In') {
          days[dateStr]['Stock In'] += Math.abs(t.quantity);
        } else if (t.type === 'Stock Out') {
          days[dateStr]['Stock Out'] += Math.abs(t.quantity);
        }
      }
    });

    return Object.values(days);
  }, [transactions]);

  // Top stock levels
  const topStockProducts = React.useMemo(() => {
    return [...products]
      .sort((a, b) => b.stock - a.stock)
      .slice(0, 5)
      .map(p => ({ name: p.name, stock: p.stock }));
  }, [products]);

  const handleRestockSubmit = (e) => {
    e.preventDefault();
    if (!restockProduct || !restockAmount) return;
    const success = adjustStock(
      restockProduct.id, 
      parseInt(restockAmount), 
      'Stock In', 
      'Quick Restock', 
      'Replenishment requested via dashboard shortcuts'
    );
    if (success) {
      setRestockProduct(null);
      setRestockAmount('');
    }
  };

  const topValueProducts = React.useMemo(() => {
    return [...products]
      .map(p => ({ name: p.name, value: p.price * p.stock }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [products]);

  const getRecentLogs = () => {
    return transactions.slice(0, 5);
  };

  return (
    <div className="page-container">
      {/* 1. KPI Cards Row */}
      <div className="metrics-grid">
        <div className="glass-card metric-card">
          <div className="metric-details">
            <span className="metric-label">Total Assets Value</span>
            <span className="metric-value">{formatCurrency(totalValuation)}</span>
            <span className="metric-change up">
              <TrendingUp size={14} /> Global valuation
            </span>
          </div>
          <div className="metric-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
            <DollarSign size={24} />
          </div>
        </div>

        <div className="glass-card metric-card">
          <div className="metric-details">
            <span className="metric-label">Total Products</span>
            <span className="metric-value">{totalProducts}</span>
            <span className="metric-change" style={{ color: 'var(--text-muted)' }}>
              Unique catalog SKUs
            </span>
          </div>
          <div className="metric-icon" style={{ background: 'var(--purple-light)', color: 'var(--purple)' }}>
            <Package size={24} />
          </div>
        </div>

        <div className="glass-card metric-card">
          <div className="metric-details">
            <span className="metric-label">Low Stock items</span>
            <span className="metric-value" style={{ color: lowStockCount > 0 ? 'var(--warning)' : 'inherit' }}>{lowStockCount}</span>
            <span className="metric-change down" style={{ color: lowStockCount > 0 ? 'var(--warning)' : 'var(--text-muted)' }}>
              <AlertTriangle size={14} /> Below safety limit
            </span>
          </div>
          <div className="metric-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}>
            <AlertTriangle size={24} />
          </div>
        </div>

        <div className="glass-card metric-card">
          <div className="metric-details">
            <span className="metric-label">Out of Stock</span>
            <span className="metric-value" style={{ color: outOfStockCount > 0 ? 'var(--danger)' : 'inherit' }}>{outOfStockCount}</span>
            <span className="metric-change down" style={{ color: outOfStockCount > 0 ? 'var(--danger)' : 'var(--text-muted)' }}>
              <ShoppingBag size={14} /> Critical reorders
            </span>
          </div>
          <div className="metric-icon" style={{ background: 'var(--danger-light)', color: 'var(--danger)' }}>
            <ShoppingBag size={24} />
          </div>
        </div>
      </div>

      {/* 2. Charts Section */}
      <div className="charts-grid">
        <div className="glass-card" style={{ minHeight: '380px' }}>
          <div className="chart-header">
            <h3 className="chart-title">Stock Activity Trends (7 Days)</h3>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Flow ledger inputs vs outputs</span>
          </div>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={movementTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--success)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--success)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--danger)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--danger)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    background: 'var(--bg-secondary)', 
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                    borderRadius: 'var(--radius-md)'
                  }} 
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Area type="monotone" dataKey="Stock In" stroke="var(--success)" fillOpacity={1} fill="url(#colorIn)" strokeWidth={2} />
                <Area type="monotone" dataKey="Stock Out" stroke="var(--danger)" fillOpacity={1} fill="url(#colorOut)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card" style={{ minHeight: '380px' }}>
          <div className="chart-header">
            <h3 className="chart-title">Asset Allocation</h3>
          </div>
          <div style={{ width: '100%', height: '240px' }}>
            {categoryValData.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '13px' }}>
                No active stock values.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryValData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryValData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Asset Value']}
                    contentStyle={{ 
                      background: 'var(--bg-secondary)', 
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                      borderRadius: 'var(--radius-md)'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginTop: '12px' }}>
            {categoryValData.map((item, index) => (
              <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: COLORS[index % COLORS.length] }}></span>
                <span style={{ color: 'var(--text-secondary)' }}>{item.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* New Widget: Top 5 Valued Products */}
        <div className="glass-card" style={{ minHeight: '380px' }}>
          <div className="chart-header">
            <h3 className="chart-title">Top 5 Asset Contributors</h3>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Highest value in stock</span>
          </div>
          <div style={{ width: '100%', height: '300px' }}>
            {topValueProducts.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '13px' }}>
                No active stock values.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topValueProducts} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" width={120} stroke="var(--text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, 'Total Value']}
                    contentStyle={{ 
                      background: 'var(--bg-secondary)', 
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                      borderRadius: 'var(--radius-md)'
                    }} 
                  />
                  <Bar dataKey="value" fill="var(--primary)" radius={[0, 4, 4, 0]}>
                    {topValueProducts.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* 3. Lower Widgets Row */}
      <div className="charts-grid widgets-grid">
        {/* Left Column: Low Stock Action Board */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Critical Restock Alerts</h3>
            <button 
              className="btn btn-secondary" 
              style={{ padding: '6px 12px', fontSize: '12px' }}
              onClick={() => setActivePage('products')}
            >
              Manage Catalog
            </button>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', maxHeight: '320px' }}>
            {products.filter(p => p.stock <= p.threshold).length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0', fontSize: '13px' }}>
                All items in catalog are well above threshold limits!
              </div>
            ) : (
              products.filter(p => p.stock <= p.threshold).map(product => (
                <div key={product.id} className="alert-row" style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', padding: '12px 16px', border: '1px solid var(--border-color)' }}>
                  <div className="alert-info">
                    <div style={{ 
                      width: '8px', 
                      height: '8px', 
                      borderRadius: '50%', 
                      background: product.stock === 0 ? 'var(--danger)' : 'var(--warning)',
                      boxShadow: `0 0 8px ${product.stock === 0 ? 'var(--danger)' : 'var(--warning)'}`
                    }}></div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span className="alert-title">{product.name}</span>
                      <span className="alert-meta">SKU: {product.sku} | Supplier: {product.supplier}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: product.stock === 0 ? 'var(--danger)' : 'var(--warning)' }}>
                        {product.stock} units
                      </span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                        Limit: {product.threshold}
                      </span>
                    </div>
                    <button 
                      className="btn btn-primary btn-icon"
                      onClick={() => setRestockProduct(product)}
                      title="Quick Restock"
                      style={{ background: product.stock === 0 ? 'var(--danger)' : 'var(--primary)', boxShadow: 'none' }}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Recent Activity Feed */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Recent Activity Ledger</h3>
            <button 
              className="btn btn-secondary" 
              style={{ padding: '6px 12px', fontSize: '12px' }}
              onClick={() => setActivePage('history')}
            >
              Full History
            </button>
          </div>

          <div className="log-timeline">
            {getRecentLogs().length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0', fontSize: '13px' }}>
                No stock transactions logged yet.
              </div>
            ) : (
              getRecentLogs().map((log) => {
                const isStockIn = log.type === 'Stock In';
                const isStockOut = log.type === 'Stock Out';
                return (
                  <div key={log.id} className="log-item" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                    <div 
                      className="log-icon" 
                      style={{ 
                        background: isStockIn ? 'var(--success-light)' : isStockOut ? 'var(--danger-light)' : 'var(--info-light)',
                        color: isStockIn ? 'var(--success)' : isStockOut ? 'var(--danger)' : 'var(--info)'
                      }}
                    >
                      {isStockIn ? <ArrowUpRight size={18} /> : isStockOut ? <ArrowDownRight size={18} /> : <RefreshCw size={18} />}
                    </div>
                    <div className="log-details">
                      <div className="log-text">
                        <strong>{log.productName}</strong> ({log.sku}) - 
                        <span style={{ 
                          fontWeight: 700, 
                          color: isStockIn ? 'var(--success)' : isStockOut ? 'var(--danger)' : 'var(--info)',
                          margin: '0 4px'
                        }}>
                          {isStockIn ? '+' : isStockOut ? '-' : ''}{Math.abs(log.quantity)} units
                        </span> 
                        via <span style={{ textTransform: 'lowercase', color: 'var(--text-secondary)' }}>{log.type}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '12px', fontSize: '11px', color: 'var(--text-muted)' }}>
                        <span>Reason: {log.reason}</span>
                        {log.notes && <span>• Note: {log.notes}</span>}
                      </div>
                    </div>
                    <div className="log-time">
                      {new Date(log.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Quick Restock Modal Dialog */}
      {restockProduct && (
        <div className="modal-overlay" onClick={() => setRestockProduct(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Quick Restock Product</h3>
              <button className="modal-close" onClick={() => setRestockProduct(null)}>
                <Minus size={20} />
              </button>
            </div>
            
            <form onSubmit={handleRestockSubmit}>
              <div style={{ marginBottom: '16px', background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Product:</div>
                <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>{restockProduct.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  SKU: {restockProduct.sku} | Current Stock: <strong>{restockProduct.stock}</strong> units
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Restock Quantity</label>
                <input 
                  type="number" 
                  className="form-input" 
                  required 
                  min="1" 
                  placeholder="Enter units to add..." 
                  value={restockAmount}
                  onChange={(e) => setRestockAmount(e.target.value)}
                  autoFocus
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setRestockProduct(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Log Restock</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
