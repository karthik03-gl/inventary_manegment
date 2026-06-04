import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  SlidersHorizontal, 
  RefreshCw, 
  AlertTriangle,
  ArrowUpDown,
  FilterX,
  Eye,
  Info
} from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Products({ searchTerm, setSearchTerm }) {
  const { 
    products, 
    categories, 
    suppliers, 
    addProduct, 
    updateProduct, 
    deleteProduct, 
    adjustStock,
    formatCurrency
  } = useInventory();

  // State controls
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSupplier, setSelectedSupplier] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  
  // Sort State
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc'); // asc or desc

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [stockAdjustProduct, setStockAdjustProduct] = useState(null);
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState(null);
  const [viewProductDetails, setViewProductDetails] = useState(null);

  // Form states
  const [productForm, setProductForm] = useState({
    name: '', sku: '', category: '', supplier: '', price: '', stock: '', threshold: '', description: ''
  });
  const [adjustForm, setAdjustForm] = useState({
    amount: '', type: 'Stock In', reason: 'Restock order', notes: ''
  });

  // Common adjustment reasons
  const stockInReasons = ['Initial procurement', 'Restock order', 'Customer return', 'Inventory count correction'];
  const stockOutReasons = ['Sale order', 'Damaged goods write-off', 'Internal allocation', 'Stolen/Lost inventory', 'Inventory count correction'];

  // Handle Sort
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Filter & Sort Products logic
  const filteredProducts = React.useMemo(() => {
    let result = [...products];

    // Search term filter (from global search in header + products bar)
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(term) || 
        p.sku.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term) ||
        p.supplier.toLowerCase().includes(term)
      );
    }

    // Category filter
    if (selectedCategory !== 'All') {
      result = result.filter(p => p.category === selectedCategory);
    }

    // Supplier filter
    if (selectedSupplier !== 'All') {
      result = result.filter(p => p.supplier === selectedSupplier);
    }

    // Status filter
    if (selectedStatus !== 'All') {
      result = result.filter(p => {
        if (selectedStatus === 'In Stock') return p.stock > p.threshold;
        if (selectedStatus === 'Low Stock') return p.stock <= p.threshold && p.stock > 0;
        if (selectedStatus === 'Out of Stock') return p.stock === 0;
        return true;
      });
    }

    // Sort sorting
    result.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      // Value calculation sorting helper
      if (sortField === 'value') {
        aVal = a.price * a.stock;
        bVal = b.price * b.stock;
      }

      if (typeof aVal === 'string') {
        return sortDirection === 'asc' 
          ? aVal.localeCompare(bVal) 
          : bVal.localeCompare(aVal);
      } else {
        return sortDirection === 'asc' 
          ? aVal - bVal 
          : bVal - aVal;
      }
    });

    return result;
  }, [products, searchTerm, selectedCategory, selectedSupplier, selectedStatus, sortField, sortDirection]);

  // Handle Add Product Submit
  const handleAddSubmit = (e) => {
    e.preventDefault();
    // Validate SKU format (simple alphanumeric + dashes)
    if (!productForm.sku.trim()) return;
    
    const success = addProduct({
      ...productForm,
      category: productForm.category || categories[0]?.name || 'Uncategorized',
      supplier: productForm.supplier || suppliers[0]?.name || 'Unknown',
    });

    if (success) {
      setIsAddModalOpen(false);
      resetProductForm();
    }
  };

  // Handle Edit Product Submit
  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    
    const success = updateProduct(editingProduct.id, productForm);
    if (success) {
      setEditingProduct(null);
      resetProductForm();
    }
  };

  // Handle Adjust Stock Submit
  const handleAdjustSubmit = (e) => {
    e.preventDefault();
    if (!stockAdjustProduct) return;

    const amountNum = parseInt(adjustForm.amount);
    const success = adjustStock(
      stockAdjustProduct.id,
      amountNum,
      adjustForm.type,
      adjustForm.reason,
      adjustForm.notes
    );

    if (success) {
      setStockAdjustProduct(null);
      setAdjustForm({ amount: '', type: 'Stock In', reason: 'Restock order', notes: '' });
    }
  };

  // Delete Action confirmed
  const handleDeleteConfirm = () => {
    if (!deleteConfirmProduct) return;
    deleteProduct(deleteConfirmProduct.id);
    setDeleteConfirmProduct(null);
  };

  // Form Reset helper
  const resetProductForm = () => {
    setProductForm({
      name: '', sku: '', category: categories[0]?.name || '', supplier: suppliers[0]?.name || '', price: '', stock: '', threshold: '', description: ''
    });
  };

  // Populate form for editing
  const openEditModal = (product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      supplier: product.supplier,
      price: product.price.toString(),
      stock: product.stock.toString(),
      threshold: product.threshold.toString(),
      description: product.description || ''
    });
  };

  // Open adjustment modal
  const openAdjustModal = (product) => {
    setStockAdjustProduct(product);
    setAdjustForm({
      amount: '',
      type: 'Stock In',
      reason: 'Restock order',
      notes: ''
    });
  };

  const getStockStatusTag = (product) => {
    if (product.stock === 0) return <span className="badge-tag out-of-stock">Out of stock</span>;
    if (product.stock <= product.threshold) return <span className="badge-tag low-stock">Low stock</span>;
    return <span className="badge-tag in-stock">In stock</span>;
  };

  const clearFilters = () => {
    setSelectedCategory('All');
    setSelectedSupplier('All');
    setSelectedStatus('All');
    setSearchTerm('');
  };

  return (
    <div className="page-container">
      {/* 1. Filter Toolbar */}
      <div className="toolbar">
        <div className="toolbar-filters">
          <div className="toolbar-search">
            <Search size={16} className="text-muted" style={{ color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search SKU or name..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select 
            className="select-filter"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>

          <select 
            className="select-filter"
            value={selectedSupplier}
            onChange={(e) => setSelectedSupplier(e.target.value)}
          >
            <option value="All">All Suppliers</option>
            {suppliers.map(s => (
              <option key={s.id} value={s.name}>{s.name}</option>
            ))}
          </select>

          <select 
            className="select-filter"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>

          {(selectedCategory !== 'All' || selectedSupplier !== 'All' || selectedStatus !== 'All' || searchTerm) && (
            <button className="btn btn-secondary" onClick={clearFilters} style={{ padding: '8px 12px' }} title="Clear filters">
              <FilterX size={16} />
            </button>
          )}
        </div>

        <button 
          className="btn btn-primary"
          onClick={() => { resetProductForm(); setIsAddModalOpen(true); }}
        >
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* 2. Catalog Table */}
      <div className="glass-card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>
                  Product Name <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th onClick={() => handleSort('sku')} style={{ cursor: 'pointer' }}>
                  SKU <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th onClick={() => handleSort('category')} style={{ cursor: 'pointer' }}>
                  Category <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th onClick={() => handleSort('supplier')} style={{ cursor: 'pointer' }}>
                  Supplier <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th onClick={() => handleSort('price')} style={{ cursor: 'pointer', textAlign: 'right' }}>
                  Price <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th onClick={() => handleSort('stock')} style={{ cursor: 'pointer', textAlign: 'right' }}>
                  Stock <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th onClick={() => handleSort('value')} style={{ cursor: 'pointer', textAlign: 'right' }}>
                  Assets Value <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                </th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '48px 0' }}>
                    <div className="empty-state">
                      <SlidersHorizontal size={40} className="empty-state-icon" />
                      <h3>No products found</h3>
                      <p>Adjust your search filters or add a new inventory item to the catalog.</p>
                      <button className="btn btn-secondary" onClick={clearFilters}>Clear Filters</button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const itemValuation = product.price * product.stock;
                  const stockPercentage = Math.min(100, (product.stock / (product.threshold * 2 || 10)) * 100);
                  const isLow = product.stock <= product.threshold;
                  
                  return (
                    <tr key={product.id}>
                      <td style={{ fontWeight: '600' }}>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span>{product.name}</span>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '400', maxWidth: '220px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {product.description || 'No description provided.'}
                          </span>
                        </div>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontWeight: '500', color: 'var(--primary)' }}>{product.sku}</td>
                      <td>
                        <span className="badge-tag" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
                          {product.category}
                        </span>
                      </td>
                      <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{product.supplier}</td>
                      <td style={{ textAlign: 'right', fontWeight: '600' }}>{formatCurrency(product.price)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                          <span style={{ fontWeight: '700', color: isLow ? 'var(--warning)' : 'inherit' }}>
                            {product.stock}
                          </span>
                          <div className="progress-bar-container" style={{ width: '60px' }}>
                            <div 
                              className="progress-bar" 
                              style={{ 
                                width: `${stockPercentage}%`, 
                                background: product.stock === 0 ? 'var(--danger)' : isLow ? 'var(--warning)' : 'var(--success)' 
                              }}
                            ></div>
                          </div>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '700', color: 'var(--text-primary)' }}>
                        {formatCurrency(itemValuation)}
                      </td>
                      <td>{getStockStatusTag(product)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                          <button 
                            className="btn btn-secondary btn-icon"
                            onClick={() => setViewProductDetails(product)}
                            title="View Details"
                          >
                            <Eye size={14} />
                          </button>
                          <button 
                            className="btn btn-secondary btn-icon"
                            onClick={() => openAdjustModal(product)}
                            title="Stock In/Out"
                          >
                            <RefreshCw size={14} />
                          </button>
                          <button 
                            className="btn btn-secondary btn-icon"
                            onClick={() => openEditModal(product)}
                            title="Edit Product"
                          >
                            <Edit size={14} />
                          </button>
                          <button 
                            className="btn btn-secondary btn-icon"
                            onClick={() => setDeleteConfirmProduct(product)}
                            title="Delete"
                            style={{ color: 'var(--danger)', hoverColor: '#fff' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile-only cards list view */}
      <div className="mobile-products-list mobile-only">
        {filteredProducts.length === 0 ? (
          <div className="glass-card empty-state">
            <SlidersHorizontal size={40} className="empty-state-icon" />
            <h3>No products found</h3>
            <p>Adjust your search filters or add a new inventory item to the catalog.</p>
            <button className="btn btn-secondary" onClick={clearFilters}>Clear Filters</button>
          </div>
        ) : (
          filteredProducts.map((product) => {
            const itemValuation = product.price * product.stock;
            const stockPercentage = Math.min(100, (product.stock / (product.threshold * 2 || 10)) * 100);
            const isLow = product.stock <= product.threshold;
            
            return (
              <div key={product.id} className="glass-card mobile-product-card">
                <div className="card-header">
                  <div>
                    <h4 style={{ margin: 0 }}>{product.name}</h4>
                    <span className="sku" style={{ display: 'block', marginTop: '2px' }}>{product.sku}</span>
                  </div>
                  {getStockStatusTag(product)}
                </div>
                
                <div className="card-body">
                  <div className="card-info-row">
                    <span>Category</span>
                    <strong>{product.category}</strong>
                  </div>
                  <div className="card-info-row">
                    <span>Supplier</span>
                    <strong>{product.supplier}</strong>
                  </div>
                  <div className="card-info-row">
                    <span>Price</span>
                    <strong>{formatCurrency(product.price)}</strong>
                  </div>
                  <div className="card-info-row">
                    <span>Stock</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ color: isLow ? 'var(--warning)' : 'inherit' }}>{product.stock}</strong>
                      <div className="progress-bar-container" style={{ width: '60px' }}>
                        <div 
                          className="progress-bar" 
                          style={{ 
                            width: `${stockPercentage}%`, 
                            background: product.stock === 0 ? 'var(--danger)' : isLow ? 'var(--warning)' : 'var(--success)' 
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                  <div className="card-info-row">
                    <span>Assets Value</span>
                    <strong>{formatCurrency(itemValuation)}</strong>
                  </div>
                </div>
                
                <div className="card-actions">
                  <button 
                    className="btn btn-secondary btn-icon"
                    onClick={() => setViewProductDetails(product)}
                    title="View Details"
                  >
                    <Eye size={14} />
                  </button>
                  <button 
                    className="btn btn-secondary btn-icon"
                    onClick={() => openAdjustModal(product)}
                    title="Stock In/Out"
                  >
                    <RefreshCw size={14} />
                  </button>
                  <button 
                    className="btn btn-secondary btn-icon"
                    onClick={() => openEditModal(product)}
                    title="Edit Product"
                  >
                    <Edit size={14} />
                  </button>
                  <button 
                    className="btn btn-secondary btn-icon"
                    onClick={() => setDeleteConfirmProduct(product)}
                    title="Delete"
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 3. Modal Forms */}
      {/* 3.1. Add Product Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Catalog Product</h3>
              <button className="modal-close" onClick={() => setIsAddModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  placeholder="e.g. iPad Air 11"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">SKU Code</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    required
                    placeholder="e.g. TECH-IPAD11"
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Price (INR)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    className="form-input" 
                    required
                    min="0"
                    placeholder="50,000.00"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select 
                    className="form-input"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Supplier</label>
                  <select 
                    className="form-input"
                    value={productForm.supplier}
                    onChange={(e) => setProductForm({ ...productForm, supplier: e.target.value })}
                  >
                    {suppliers.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Opening Stock</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    required
                    min="0"
                    placeholder="e.g. 50"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Safety Threshold (Low Limit)</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    required
                    min="1"
                    placeholder="e.g. 5"
                    value={productForm.threshold}
                    onChange={(e) => setProductForm({ ...productForm, threshold: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea 
                  className="form-input"
                  style={{ height: '80px', resize: 'none' }}
                  placeholder="Detailed specifications or location..."
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                ></textarea>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3.2. Edit Product Modal */}
      {editingProduct && (
        <div className="modal-overlay" onClick={() => setEditingProduct(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Product Details</h3>
              <button className="modal-close" onClick={() => setEditingProduct(null)}>&times;</button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">SKU Code</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    required
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Price (INR)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    className="form-input" 
                    required
                    min="0"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select 
                    className="form-input"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Supplier</label>
                  <select 
                    className="form-input"
                    value={productForm.supplier}
                    onChange={(e) => setProductForm({ ...productForm, supplier: e.target.value })}
                  >
                    {suppliers.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Current Stock</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    required
                    min="0"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Safety Threshold</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    required
                    min="1"
                    value={productForm.threshold}
                    onChange={(e) => setProductForm({ ...productForm, threshold: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-input"
                  style={{ height: '80px', resize: 'none' }}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                ></textarea>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingProduct(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3.3. Stock Adjust Modal */}
      {stockAdjustProduct && (
        <div className="modal-overlay" onClick={() => setStockAdjustProduct(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Stock Movement</h3>
              <button className="modal-close" onClick={() => setStockAdjustProduct(null)}>&times;</button>
            </div>

            <form onSubmit={handleAdjustSubmit}>
              <div style={{ marginBottom: '16px', background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Product:</div>
                <div style={{ fontSize: '15px', fontWeight: 700 }}>{stockAdjustProduct.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  SKU: {stockAdjustProduct.sku} | Current On-Hand: <strong>{stockAdjustProduct.stock}</strong> units
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Transaction Type</label>
                  <select 
                    className="form-input"
                    value={adjustForm.type}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      const defaultReason = nextType === 'Stock In' ? 'Restock order' : 'Sale order';
                      setAdjustForm({ ...adjustForm, type: nextType, reason: defaultReason });
                    }}
                  >
                    <option value="Stock In">Stock In (+ Add)</option>
                    <option value="Stock Out">Stock Out (- Release)</option>
                    <option value="Adjustment">Adjustment / Corection</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    required 
                    min="1" 
                    placeholder="Units quantity..." 
                    value={adjustForm.amount}
                    onChange={(e) => setAdjustForm({ ...adjustForm, amount: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Reason Code</label>
                <select 
                  className="form-input"
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                >
                  {adjustForm.type === 'Stock In' ? (
                    stockInReasons.map(r => <option key={r} value={r}>{r}</option>)
                  ) : adjustForm.type === 'Stock Out' ? (
                    stockOutReasons.map(r => <option key={r} value={r}>{r}</option>)
                  ) : (
                    <>
                      <option value="Inventory count correction">Inventory count correction</option>
                      <option value="Damaged goods write-off">Damaged goods write-off</option>
                      <option value="Other">Other (specify in notes)</option>
                    </>
                  )}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Journal Notes (Optional)</label>
                <textarea 
                  className="form-input"
                  style={{ height: '60px', resize: 'none' }}
                  placeholder="Record order numbers, inspection logs, etc..."
                  value={adjustForm.notes}
                  onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                ></textarea>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setStockAdjustProduct(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Process Transaction</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3.4. View Product Details Modal */}
      {viewProductDetails && (
        <div className="modal-overlay" onClick={() => setViewProductDetails(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Product Specifications</h3>
              <button className="modal-close" onClick={() => setViewProductDetails(null)}>&times;</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: '700' }}>{viewProductDetails.name}</h2>
                  <span style={{ fontSize: '13px', color: 'var(--primary)', fontFamily: 'monospace', fontWeight: '700' }}>SKU: {viewProductDetails.sku}</span>
                </div>
                {getStockStatusTag(viewProductDetails)}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Catalog Category</div>
                  <div style={{ fontSize: '14px', fontWeight: '600', marginTop: '4px' }}>{viewProductDetails.category}</div>
                </div>

                <div style={{ background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Registered Supplier</div>
                  <div style={{ fontSize: '14px', fontWeight: '600', marginTop: '4px' }}>{viewProductDetails.supplier}</div>
                </div>

                <div style={{ background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Unit Selling Price</div>
                  <div style={{ fontSize: '16px', fontWeight: '750', color: 'var(--success)', marginTop: '4px' }}>{formatCurrency(viewProductDetails.price)}</div>
                </div>

                <div style={{ background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>On-Hand Stock Levels</div>
                  <div style={{ fontSize: '14px', fontWeight: '650', marginTop: '4px' }}>
                    {viewProductDetails.stock} <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '400' }}>(Safety Limit: {viewProductDetails.threshold})</span>
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--bg-tertiary)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600', marginBottom: '8px' }}>Description</div>
                <div style={{ fontSize: '13px', lineHeight: '1.5', color: 'var(--text-secondary)' }}>
                  {viewProductDetails.description || 'No description listed for this catalog product.'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', background: 'var(--primary-light)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid hsla(250, 95%, 62%, 0.2)', fontSize: '12px', color: 'var(--text-secondary)', alignItems: 'center' }}>
                <Info size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <span>
                  Total valuation assets for this item equals <strong>{formatCurrency(viewProductDetails.price * viewProductDetails.stock)} INR</strong>.
                </span>
              </div>

              <div style={{ display: 'flex', justifySelf: 'flex-end', marginTop: '12px' }}>
                <button type="button" className="btn btn-secondary" style={{ marginLeft: 'auto' }} onClick={() => setViewProductDetails(null)}>Close Specs</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3.5. Delete Product Confirmation */}
      {deleteConfirmProduct && (
        <div className="modal-overlay" onClick={() => setDeleteConfirmProduct(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3 className="modal-title" style={{ color: 'var(--danger)' }}>Confirm Deletion</h3>
              <button className="modal-close" onClick={() => setDeleteConfirmProduct(null)}>&times;</button>
            </div>

            <div style={{ fontSize: '14px', lineHeight: '1.5', color: 'var(--text-secondary)', marginBottom: '24px' }}>
              Are you sure you want to remove <strong>{deleteConfirmProduct.name}</strong> ({deleteConfirmProduct.sku}) from the catalog? This will write off the remaining <strong>{deleteConfirmProduct.stock}</strong> units and erase details permanently.
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setDeleteConfirmProduct(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDeleteConfirm}>Delete Product</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
