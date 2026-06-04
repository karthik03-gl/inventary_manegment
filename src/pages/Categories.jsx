import React, { useState } from 'react';
import { Plus, FolderPlus, Tags, AlertTriangle, FileSpreadsheet, Trash2 } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Categories() {
  const { categories, products, addCategory, deleteCategory, formatCurrency } = useInventory();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', code: '' });

  // Compute category statistics (number of products, total value)
  const getCategoryStats = (categoryName) => {
    const categoryProducts = products.filter(
      (p) => p.category.toLowerCase() === categoryName.toLowerCase()
    );
    const count = categoryProducts.length;
    const valuation = categoryProducts.reduce((sum, p) => sum + p.price * p.stock, 0);
    return { count, valuation };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    
    const success = addCategory(form);
    if (success) {
      setIsAddOpen(false);
      setForm({ name: '', description: '', code: '' });
    }
  };

  return (
    <div className="page-container">
      {/* Header bar */}
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Tags className="text-primary" style={{ color: 'var(--primary)' }} size={20} />
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Organize catalog products into operational categories
          </span>
        </div>
        <button className="btn btn-primary" onClick={() => setIsAddOpen(true)}>
          <Plus size={16} /> Add Category
        </button>
      </div>

      {/* Grid of Cards */}
      <div className="category-grid">
        {categories.map((category) => {
          const stats = getCategoryStats(category.name);
          return (
            <div key={category.id} className="glass-card category-card interactive">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <div 
                    style={{ 
                      width: '40px', 
                      height: '40px', 
                      borderRadius: 'var(--radius-md)', 
                      background: 'var(--primary-light)', 
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '700',
                      fontFamily: 'monospace'
                    }}
                  >
                    {category.code || category.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: '700' }}>{category.name}</h3>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Code: {category.code}</span>
                  </div>
                </div>
                <button 
                  className="btn btn-secondary btn-icon"
                  onClick={() => deleteCategory(category.id)}
                  title="Delete Category"
                  style={{ color: 'var(--danger)', height: '28px', width: '28px', border: 'none', background: 'none' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4', minHeight: '38px' }}>
                {category.description || 'No description provided.'}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', marginTop: '4px' }}>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>SKU count</span>
                  <span style={{ fontSize: '16px', fontWeight: '700' }}>{stats.count} items</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Valuation</span>
                  <span style={{ fontSize: '16px', fontWeight: '750', color: 'var(--success)' }}>
                    {formatCurrency(stats.valuation)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Modal */}
      {isAddOpen && (
        <div className="modal-overlay" onClick={() => setIsAddOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Product Category</h3>
              <button className="modal-close" onClick={() => setIsAddOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Category Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  placeholder="e.g. Tools & Hardware"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Short Code (4 characters max)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength="4"
                  placeholder="e.g. TOOL"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-input" 
                  style={{ height: '80px', resize: 'none' }}
                  placeholder="Explain what kind of products go into this category..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Category</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
