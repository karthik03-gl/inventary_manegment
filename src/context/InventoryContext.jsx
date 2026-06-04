import React, { createContext, useState, useEffect, useContext } from 'react';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { app } from '../firebase';

const InventoryContext = createContext();

// Seed initial data helper
const initialCategories = [
  { id: 'cat-1', name: 'Electronics', description: 'Computers, screens, peripherals and smart gadgets', code: 'ELEC' },
  { id: 'cat-2', name: 'Office Supplies', description: 'Stationery, paper products, pens and packaging utilities', code: 'OFFS' },
  { id: 'cat-3', name: 'Furniture', description: 'Desks, ergonomic chairs, file cabinets and lounge sets', code: 'FURN' },
  { id: 'cat-4', name: 'Apparel', description: 'Company shirts, caps, jackets and promotional outerwear', code: 'APPR' },
  { id: 'cat-5', name: 'Packaging', description: 'Cardboard boxes, shipping tape, bubble wrap and envelopes', code: 'PACK' },
];

const initialSuppliers = [
  { id: 'sup-1', name: 'Tech Solutions Inc.', contact: 'John Doe', email: 'john@techsolutions.com', phone: '+1 (555) 0199', status: 'Active' },
  { id: 'sup-2', name: 'Office Depot Ltd.', contact: 'Jane Smith', email: 'jane@officedepot.com', phone: '+1 (555) 0143', status: 'Active' },
  { id: 'sup-3', name: 'Luxe Woods Co.', contact: 'Robert Johnson', email: 'robert@luxewoods.com', phone: '+1 (555) 0122', status: 'Active' },
  { id: 'sup-4', name: 'Global Fabrics LLC', contact: 'Emily Davis', email: 'emily@globalfabrics.com', phone: '+1 (555) 0187', status: 'Active' },
];

const initialProducts = [
  { id: 'prod-1', name: 'MacBook Pro 16"', sku: 'TECH-MBP16', category: 'Electronics', supplier: 'Tech Solutions Inc.', price: 2499.00, stock: 15, threshold: 5, description: 'Apple M3 Pro chip, 18GB Unified Memory, 512GB SSD storage.' },
  { id: 'prod-2', name: 'Dell UltraSharp 27"', sku: 'TECH-DEL27', category: 'Electronics', supplier: 'Tech Solutions Inc.', price: 499.00, stock: 8, threshold: 10, description: '4K USB-C Hub Monitor with color calibration and IPS Black panel.' },
  { id: 'prod-3', name: 'Ergonomic Office Chair', sku: 'FURN-ERGO', category: 'Furniture', supplier: 'Luxe Woods Co.', price: 349.00, stock: 4, threshold: 6, description: 'Full mesh back, adjustable armrests, lumbar support and seat depth.' },
  { id: 'prod-4', name: 'Standing Desk (Motorized)', sku: 'FURN-STAND', category: 'Furniture', supplier: 'Luxe Woods Co.', price: 599.00, stock: 12, threshold: 3, description: 'Dual motor, digital controller with 3 height presets and anti-collision.' },
  { id: 'prod-5', name: 'Premium Hardcover Notebook', sku: 'OFF-NOTE', category: 'Office Supplies', supplier: 'Office Depot Ltd.', price: 12.99, stock: 85, threshold: 20, description: 'Dotted pages, 120gsm ink-proof paper, expandable inner pocket.' },
  { id: 'prod-6', name: 'Gel Ink Pens (Box of 12)', sku: 'OFF-PENS', category: 'Office Supplies', supplier: 'Office Depot Ltd.', price: 15.50, stock: 120, threshold: 15, description: 'Fine point 0.5mm black gel ink pens for smudge-free write flow.' },
  { id: 'prod-7', name: 'Branded Cotton T-Shirt', sku: 'APP-TSHIRT', category: 'Apparel', supplier: 'Global Fabrics LLC', price: 25.00, stock: 0, threshold: 10, description: '100% organic cotton promotional crewneck shirt with embroidered chest logo.' },
  { id: 'prod-8', name: 'Mailing Boxes (Pack of 50)', sku: 'PKG-BOX50', category: 'Packaging', supplier: 'Office Depot Ltd.', price: 45.00, stock: 30, threshold: 8, description: '12x9x6 inch recycled cardboard boxes for shipping small parcels.' },
];

const initialTransactions = [
  { id: 't-1', productId: 'prod-1', productName: 'MacBook Pro 16"', sku: 'TECH-MBP16', type: 'Stock In', quantity: 10, date: '2026-05-25T10:30:00Z', reason: 'Initial procurement', notes: 'Supplier delivery' },
  { id: 't-2', productId: 'prod-3', productName: 'Ergonomic Office Chair', sku: 'FURN-ERGO', type: 'Stock Out', quantity: 2, date: '2026-05-26T14:15:00Z', reason: 'Sale order', notes: 'Order #ORD-9821' },
  { id: 't-3', productId: 'prod-7', productName: 'Branded Cotton T-Shirt', sku: 'APP-TSHIRT', type: 'Adjustment', quantity: -10, date: '2026-05-27T09:00:00Z', reason: 'Damaged goods write-off', notes: 'Water damage in warehouse section B' },
  { id: 't-4', productId: 'prod-5', productName: 'Premium Hardcover Notebook', sku: 'OFF-NOTE', type: 'Stock In', quantity: 50, date: '2026-05-27T16:45:00Z', reason: 'Restock order', notes: 'Monthly office supply replenishment' },
  { id: 't-5', productId: 'prod-2', productName: 'Dell UltraSharp 27"', sku: 'TECH-DEL27', type: 'Stock Out', quantity: 5, date: '2026-05-28T11:20:00Z', reason: 'Sale order', notes: 'Order #ORD-9844' }
];

const initialUsers = [
  { username: 'Admin Apex', email: 'admin@apex.com', password: 'password', role: 'Administrator' },
];

export const formatCurrency = (value) => {
  return '₹' + Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

export const InventoryProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('apex_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [toasts, setToasts] = useState([]);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('apex_theme');
    return saved || 'dark';
  });

  // Fetch all collections from backend API
  const fetchData = async () => {
    try {
      const prodRes = await fetch('/api/products');
      if (prodRes.ok) setProducts(await prodRes.json());

      const catRes = await fetch('/api/categories');
      if (catRes.ok) setCategories(await catRes.json());

      const supRes = await fetch('/api/suppliers');
      if (supRes.ok) setSuppliers(await supRes.json());

      const transRes = await fetch('/api/transactions');
      if (transRes.ok) setTransactions(await transRes.json());
    } catch (err) {
      console.error("Error fetching data from API:", err);
      showToast("Backend connection error.", "danger");
    }
  };

  // Trigger fetch when logged in
  useEffect(() => {
    if (currentUser) {
      fetchData();
    }
  }, [currentUser]);

  // Sync session and theme to localStorage
  useEffect(() => {
    localStorage.setItem('apex_current_user', JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('apex_theme', theme);
    const body = document.body;
    if (theme === 'light') {
      body.classList.add('light-theme');
    } else {
      body.classList.remove('light-theme');
    }
  }, [theme]);

  // Toast notifier engine
  const showToast = (message, type = 'info') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
    showToast(`Switched to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`, 'info');
  };

  // User Auth API Helpers
  const loginUser = async (email, password) => {
    try {
      const auth = getAuth(app);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // We mock the role and username for now since Firebase Auth only stores email by default without extra setup
      const userData = { username: user.email.split('@')[0], email: user.email, role: 'Administrator' };
      setCurrentUser(userData);
      showToast(`Welcome back, ${userData.username}!`, 'success');
      return true;
    } catch (e) {
      console.error(e);
      showToast(e.message || 'Invalid email credentials or password!', 'danger');
      return false;
    }
  };

  const registerUser = async (username, email, password, role) => {
    try {
      const auth = getAuth(app);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      const userData = { username, email: user.email, role };
      setCurrentUser(userData);
      showToast(`Registration successful! Welcome, ${username}.`, 'success');
      return true;
    } catch (e) {
      console.error(e);
      showToast(e.message || 'Registration failed!', 'warning');
      return false;
    }
  };

  const logoutUser = async () => {
    try {
      const auth = getAuth(app);
      await signOut(auth);
      setCurrentUser(null);
      setProducts([]);
      setCategories([]);
      setSuppliers([]);
      setTransactions([]);
      showToast('Logged out of session.', 'info');
    } catch (e) {
      showToast('Error logging out.', 'danger');
    }
  };

  // Product CRUD
  const addProduct = async (product) => {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: product.name,
          sku: product.sku,
          category: product.category,
          supplier: product.supplier,
          price: parseFloat(product.price) || 0,
          stock: parseInt(product.stock) || 0,
          threshold: parseInt(product.threshold) || 0,
          description: product.description || ''
        })
      });
      if (res.ok) {
        const newProduct = await res.json();
        setProducts((prev) => [newProduct, ...prev]);
        // Refresh transactions ledger
        const transRes = await fetch('/api/transactions');
        if (transRes.ok) setTransactions(await transRes.json());
        showToast(`Product "${product.name}" created successfully!`, 'success');
        return true;
      } else {
        const err = await res.json();
        showToast(err.detail || 'Failed to create product!', 'danger');
        return false;
      }
    } catch (e) {
      showToast('Network error: product creation failed.', 'danger');
      return false;
    }
  };

  const updateProduct = async (id, updatedFields) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: updatedFields.name,
          sku: updatedFields.sku,
          category: updatedFields.category,
          supplier: updatedFields.supplier,
          price: parseFloat(updatedFields.price) || 0,
          stock: parseInt(updatedFields.stock) || 0,
          threshold: parseInt(updatedFields.threshold) || 0,
          description: updatedFields.description || ''
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
        // Refresh transactions
        const transRes = await fetch('/api/transactions');
        if (transRes.ok) setTransactions(await transRes.json());
        showToast(`Product "${updated.name}" updated!`, 'success');
        return true;
      } else {
        const err = await res.json();
        showToast(err.detail || 'Failed to update product!', 'danger');
        return false;
      }
    } catch (e) {
      showToast('Network error: product update failed.', 'danger');
      return false;
    }
  };

  const deleteProduct = async (id) => {
    const product = products.find((p) => p.id === id);
    if (!product) return false;
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        // Refresh transactions
        const transRes = await fetch('/api/transactions');
        if (transRes.ok) setTransactions(await transRes.json());
        showToast(`Product "${product.name}" deleted`, 'warning');
        return true;
      } else {
        const err = await res.json();
        showToast(err.detail || 'Failed to delete product!', 'danger');
        return false;
      }
    } catch (e) {
      showToast('Network error: product deletion failed.', 'danger');
      return false;
    }
  };

  // Stock Control Log
  const adjustStock = async (productId, amount, type, reason, notes) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return false;

    let finalAmount = parseInt(amount) || 0;
    if (finalAmount <= 0) {
      showToast('Quantity must be greater than zero', 'warning');
      return false;
    }

    try {
      const res = await fetch(`/api/products/${productId}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: finalAmount,
          type,
          reason,
          notes
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
        // Refresh transactions
        const transRes = await fetch('/api/transactions');
        if (transRes.ok) setTransactions(await transRes.json());

        if (updated.stock <= updated.threshold && updated.stock > 0) {
          showToast(`Warning: "${updated.name}" is now low in stock (${updated.stock} units remaining)`, 'warning');
        } else if (updated.stock === 0) {
          showToast(`Alert: "${updated.name}" is out of stock!`, 'danger');
        } else {
          showToast(`Stock updated for "${updated.name}"`, 'success');
        }
        return true;
      } else {
        const err = await res.json();
        showToast(err.detail || 'Failed to adjust stock!', 'danger');
        return false;
      }
    } catch (e) {
      showToast('Network error: stock adjustment failed.', 'danger');
      return false;
    }
  };

  // Categories CRUD
  const addCategory = async (cat) => {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cat.name,
          description: cat.description,
          code: cat.code
        })
      });
      if (res.ok) {
        const newCat = await res.json();
        setCategories((prev) => [...prev, newCat]);
        showToast(`Category "${cat.name}" added`, 'success');
        return true;
      } else {
        const err = await res.json();
        showToast(err.detail || 'Failed to add category!', 'warning');
        return false;
      }
    } catch (e) {
      showToast('Network error: category creation failed.', 'danger');
      return false;
    }
  };

  const deleteCategory = async (id) => {
    const cat = categories.find((c) => c.id === id);
    if (!cat) return false;

    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setCategories((prev) => prev.filter((c) => c.id !== id));
        showToast(`Category "${cat.name}" removed`, 'warning');
        return true;
      } else {
        const err = await res.json();
        showToast(err.detail || 'Failed to delete category!', 'danger');
        return false;
      }
    } catch (e) {
      showToast('Network error: category deletion failed.', 'danger');
      return false;
    }
  };

  // Suppliers CRUD
  const addSupplier = async (sup) => {
    try {
      const res = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: sup.name,
          contact: sup.contact,
          email: sup.email,
          phone: sup.phone
        })
      });
      if (res.ok) {
        const newSup = await res.json();
        setSuppliers((prev) => [...prev, newSup]);
        showToast(`Supplier "${sup.name}" added successfully!`, 'success');
        return true;
      } else {
        const err = await res.json();
        showToast(err.detail || 'Failed to add supplier!', 'warning');
        return false;
      }
    } catch (e) {
      showToast('Network error: supplier creation failed.', 'danger');
      return false;
    }
  };

  const updateSupplier = async (id, fields) => {
    try {
      const res = await fetch(`/api/suppliers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fields.name,
          contact: fields.contact,
          email: fields.email,
          phone: fields.phone,
          status: fields.status
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setSuppliers((prev) => prev.map((s) => (s.id === id ? updated : s)));
        showToast('Supplier records updated', 'success');
        return true;
      } else {
        const err = await res.json();
        showToast(err.detail || 'Failed to update supplier!', 'danger');
        return false;
      }
    } catch (e) {
      showToast('Network error: supplier update failed.', 'danger');
      return false;
    }
  };

  const deleteSupplier = async (id) => {
    const sup = suppliers.find((s) => s.id === id);
    if (!sup) return false;

    try {
      const res = await fetch(`/api/suppliers/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setSuppliers((prev) => prev.filter((s) => s.id !== id));
        showToast(`Supplier "${sup.name}" removed`, 'warning');
        return true;
      } else {
        const err = await res.json();
        showToast(err.detail || 'Failed to delete supplier!', 'danger');
        return false;
      }
    } catch (e) {
      showToast('Network error: supplier deletion failed.', 'danger');
      return false;
    }
  };

  // Reset database helper
  const resetDatabase = async () => {
    try {
      const res = await fetch('/api/reset', {
        method: 'POST'
      });
      if (res.ok) {
        await fetchData();
        showToast('Database reset to defaults successfully', 'success');
      } else {
        const err = await res.json();
        showToast(err.detail || 'Reset failed!', 'danger');
      }
    } catch (e) {
      showToast('Network error resetting database!', 'danger');
    }
  };

  return (
    <InventoryContext.Provider
      value={{
        products,
        categories,
        suppliers,
        transactions,
        currentUser,
        toasts,
        theme,
        toggleTheme,
        showToast,
        loginUser,
        registerUser,
        logoutUser,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        addCategory,
        deleteCategory,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        resetDatabase,
        formatCurrency,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = () => {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
};
