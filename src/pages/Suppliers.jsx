import React, { useState } from 'react';
import { Plus, Users, Mail, Phone, User, Trash2, Edit, Check } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Suppliers() {
  const { suppliers, products, addSupplier, updateSupplier, deleteSupplier } = useInventory();
  
  // Modal states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingSup, setEditingSup] = useState(null);
  
  // Forms state
  const [form, setForm] = useState({ name: '', contact: '', email: '', phone: '' });

  const getSourcedProductsCount = (supplierName) => {
    return products.filter(
      p => p.supplier.toLowerCase() === supplierName.toLowerCase()
    ).length;
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const success = addSupplier(form);
    if (success) {
      setIsAddOpen(false);
      resetForm();
    }
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editingSup) return;

    updateSupplier(editingSup.id, form);
    setEditingSup(null);
    resetForm();
  };

  const resetForm = () => {
    setForm({ name: '', contact: '', email: '', phone: '' });
  };

  const openEditModal = (sup) => {
    setEditingSup(sup);
    setForm({
      name: sup.name,
      contact: sup.contact,
      email: sup.email,
      phone: sup.phone
    });
  };

  return (
    <div className="page-container">
      {/* Toolbar header */}
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Users className="text-primary" style={{ color: 'var(--primary)' }} size={20} />
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Manage supplier contact directory and catalog relationships
          </span>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setIsAddOpen(true); }}>
          <Plus size={16} /> Add Supplier
        </button>
      </div>

      {/* Supplier Card Grid */}
      <div className="supplier-grid">
        {suppliers.map((sup) => {
          const productCount = getSourcedProductsCount(sup.name);
          return (
            <div key={sup.id} className="glass-card supplier-card interactive">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: '700' }}>{sup.name}</h3>
                  <span className="badge-tag" style={{ 
                    marginTop: '6px',
                    background: sup.status === 'Active' ? 'var(--success-light)' : 'var(--border-color)', 
                    color: sup.status === 'Active' ? 'var(--success)' : 'var(--text-muted)' 
                  }}>
                    {sup.status}
                  </span>
                </div>
                
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button 
                    className="btn btn-secondary btn-icon"
                    onClick={() => openEditModal(sup)}
                    title="Edit Contact"
                    style={{ border: 'none', background: 'none', width: '28px', height: '28px' }}
                  >
                    <Edit size={14} />
                  </button>
                  <button 
                    className="btn btn-secondary btn-icon"
                    onClick={() => deleteSupplier(sup.id)}
                    title="Remove Supplier"
                    style={{ color: 'var(--danger)', border: 'none', background: 'none', width: '28px', height: '28px' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="supplier-contact-info" style={{ paddingTop: '12px', borderTop: '1px solid var(--border-color)', marginTop: '8px' }}>
                <div className="supplier-contact-row">
                  <User size={14} className="text-muted" style={{ color: 'var(--text-muted)' }} />
                  <span>{sup.contact}</span>
                </div>
                <div className="supplier-contact-row">
                  <Mail size={14} className="text-muted" style={{ color: 'var(--text-muted)' }} />
                  <a href={`mailto:${sup.email}`} style={{ fontSize: '13px' }}>{sup.email}</a>
                </div>
                <div className="supplier-contact-row">
                  <Phone size={14} className="text-muted" style={{ color: 'var(--text-muted)' }} />
                  <a href={`tel:${sup.phone}`} style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{sup.phone}</a>
                </div>
              </div>

              <div style={{ background: 'var(--bg-tertiary)', padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', fontSize: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Sourced Catalog Items:</span>
                <strong style={{ color: 'var(--text-primary)', fontSize: '13px' }}>{productCount} products</strong>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Supplier Modal */}
      {isAddOpen && (
        <div className="modal-overlay" onClick={() => setIsAddOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Register Supplier</h3>
              <button className="modal-close" onClick={() => setIsAddOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  placeholder="e.g. Acme Logistics"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Representative Contact Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  placeholder="e.g. Sarah Jenkins"
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input 
                    type="email" 
                    className="form-input" 
                    required
                    placeholder="sarah@acme.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    required
                    placeholder="+1 (555) 0188"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Supplier</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Supplier Modal */}
      {editingSup && (
        <div className="modal-overlay" onClick={() => setEditingSup(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Supplier Profile</h3>
              <button className="modal-close" onClick={() => setEditingSup(null)}>&times;</button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Representative Contact Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input 
                    type="email" 
                    className="form-input" 
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingSup(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Profile</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
