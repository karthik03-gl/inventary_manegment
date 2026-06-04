import React, { createContext, useState, useEffect, useContext } from 'react';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, writeBatch } from "firebase/firestore";
import { app, db } from '../firebase';

const InventoryContext = createContext();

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

  // Fetch all collections from Firestore
  const fetchData = async () => {
    try {
      const prodSnap = await getDocs(collection(db, 'products'));
      setProducts(prodSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      const catSnap = await getDocs(collection(db, 'categories'));
      let catData = catSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      
      // Auto-seed categories if empty (specifically adding Electrical as requested)
      if (catData.length === 0) {
        const defaultCategories = [
          { name: 'Electrical', description: 'Wires, switches, breakers, and electrical components', code: 'ELEC' },
          { name: 'Electronics', description: 'Computers, screens, peripherals', code: 'ELCT' },
          { name: 'Office Supplies', description: 'Stationery and pens', code: 'OFFS' },
          { name: 'Furniture', description: 'Desks, chairs, cabinets', code: 'FURN' },
          { name: 'Packaging', description: 'Boxes, tapes, wraps', code: 'PACK' },
        ];
        const batch = writeBatch(db);
        for (const cat of defaultCategories) {
          const newDocRef = doc(collection(db, 'categories'));
          batch.set(newDocRef, cat);
          catData.push({ id: newDocRef.id, ...cat });
        }
        await batch.commit();
      }
      setCategories(catData);

      const supSnap = await getDocs(collection(db, 'suppliers'));
      setSuppliers(supSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      const transSnap = await getDocs(collection(db, 'transactions'));
      // Sort transactions by date descending
      const transData = transSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => new Date(b.date) - new Date(a.date));
      setTransactions(transData);

    } catch (err) {
      console.error("Error fetching data from Firestore:", err);
      showToast("Database connection error. Please ensure Firestore is enabled in Firebase Console.", "danger");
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
      const newProductData = {
        name: product.name,
        sku: product.sku,
        category: product.category,
        supplier: product.supplier,
        price: parseFloat(product.price) || 0,
        stock: parseInt(product.stock) || 0,
        threshold: parseInt(product.threshold) || 0,
        description: product.description || ''
      };
      
      const docRef = await addDoc(collection(db, 'products'), newProductData);
      const newProduct = { id: docRef.id, ...newProductData };
      setProducts((prev) => [newProduct, ...prev]);

      if (newProductData.stock > 0) {
        await logTransaction(docRef.id, newProductData.name, newProductData.sku, 'Stock In', newProductData.stock, 'Initial setup', 'Product created with opening stock');
      }

      showToast(`Product "${product.name}" created successfully!`, 'success');
      return true;
    } catch (e) {
      console.error(e);
      showToast('Network error: product creation failed.', 'danger');
      return false;
    }
  };

  const updateProduct = async (id, updatedFields) => {
    try {
      const updateData = {
        name: updatedFields.name,
        sku: updatedFields.sku,
        category: updatedFields.category,
        supplier: updatedFields.supplier,
        price: parseFloat(updatedFields.price) || 0,
        stock: parseInt(updatedFields.stock) || 0,
        threshold: parseInt(updatedFields.threshold) || 0,
        description: updatedFields.description || ''
      };

      const productRef = doc(db, 'products', id);
      await updateDoc(productRef, updateData);
      
      const currentProduct = products.find(p => p.id === id);
      if (currentProduct) {
        const difference = updateData.stock - currentProduct.stock;
        if (difference !== 0) {
           const transType = difference > 0 ? "Stock In" : "Stock Out";
           await logTransaction(id, updateData.name, updateData.sku, transType, Math.abs(difference), "Manual record update", "Adjusted in product edit menu");
        }
      }

      setProducts((prev) => prev.map((p) => (p.id === id ? { id, ...updateData } : p)));
      showToast(`Product "${updateData.name}" updated!`, 'success');
      return true;
    } catch (e) {
      console.error(e);
      showToast('Network error: product update failed.', 'danger');
      return false;
    }
  };

  const deleteProduct = async (id) => {
    const product = products.find((p) => p.id === id);
    if (!product) return false;
    try {
      await deleteDoc(doc(db, 'products', id));
      setProducts((prev) => prev.filter((p) => p.id !== id));
      
      const asset_valuation = formatCurrency(product.price * product.stock);
      await logTransaction("deleted", product.name, product.sku, "Adjustment", -product.stock, "Product deleted from database", `Asset value deleted: ${asset_valuation}`);

      showToast(`Product "${product.name}" deleted`, 'warning');
      return true;
    } catch (e) {
      console.error(e);
      showToast('Network error: product deletion failed.', 'danger');
      return false;
    }
  };

  // Stock Control Log Helper
  const logTransaction = async (productId, productName, sku, type, quantity, reason, notes) => {
    const transData = {
      productId,
      productName,
      sku,
      type,
      quantity,
      date: new Date().toISOString(),
      reason,
      notes: notes || ""
    };
    const docRef = await addDoc(collection(db, 'transactions'), transData);
    setTransactions(prev => [{ id: docRef.id, ...transData }, ...prev].sort((a, b) => new Date(b.date) - new Date(a.date)));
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

    let nextStock = product.stock;
    if (type === "Stock In") {
      nextStock += finalAmount;
    } else if (type === "Stock Out") {
      if (nextStock < finalAmount) {
         showToast(`Insufficient stock! Currently available: ${nextStock}`, 'danger');
         return false;
      }
      nextStock -= finalAmount;
    } else {
      nextStock = Math.max(0, nextStock + finalAmount);
      finalAmount = Math.abs(finalAmount);
    }

    try {
      await updateDoc(doc(db, 'products', productId), { stock: nextStock });
      
      setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, stock: nextStock } : p)));
      await logTransaction(productId, product.name, product.sku, type, finalAmount, reason, notes);

      if (nextStock <= product.threshold && nextStock > 0) {
        showToast(`Warning: "${product.name}" is now low in stock (${nextStock} units remaining)`, 'warning');
      } else if (nextStock === 0) {
        showToast(`Alert: "${product.name}" is out of stock!`, 'danger');
      } else {
        showToast(`Stock updated for "${product.name}"`, 'success');
      }
      return true;
    } catch (e) {
      console.error(e);
      showToast('Network error: stock adjustment failed.', 'danger');
      return false;
    }
  };

  // Categories CRUD
  const addCategory = async (cat) => {
    try {
      if (categories.find(c => c.name.toLowerCase() === cat.name.toLowerCase())) {
        showToast(`Category '${cat.name}' already exists!`, 'warning');
        return false;
      }
      const code = cat.code ? cat.code.toUpperCase() : cat.name.substring(0, 4).toUpperCase();
      const catData = { name: cat.name, description: cat.description, code };
      
      const docRef = await addDoc(collection(db, 'categories'), catData);
      setCategories((prev) => [...prev, { id: docRef.id, ...catData }]);
      showToast(`Category "${cat.name}" added`, 'success');
      return true;
    } catch (e) {
      console.error(e);
      showToast('Network error: category creation failed.', 'danger');
      return false;
    }
  };

  const deleteCategory = async (id) => {
    const cat = categories.find((c) => c.id === id);
    if (!cat) return false;
    
    if (products.find(p => p.category.toLowerCase() === cat.name.toLowerCase())) {
      showToast(`Cannot delete category '${cat.name}'. It is currently assigned to active products!`, 'danger');
      return false;
    }

    try {
      await deleteDoc(doc(db, 'categories', id));
      setCategories((prev) => prev.filter((c) => c.id !== id));
      showToast(`Category "${cat.name}" removed`, 'warning');
      return true;
    } catch (e) {
      console.error(e);
      showToast('Network error: category deletion failed.', 'danger');
      return false;
    }
  };

  // Suppliers CRUD
  const addSupplier = async (sup) => {
    try {
      if (suppliers.find(s => s.name.toLowerCase() === sup.name.toLowerCase())) {
        showToast(`Supplier '${sup.name}' is already registered!`, 'warning');
        return false;
      }
      const supData = { name: sup.name, contact: sup.contact, email: sup.email, phone: sup.phone, status: 'Active' };
      const docRef = await addDoc(collection(db, 'suppliers'), supData);
      setSuppliers((prev) => [...prev, { id: docRef.id, ...supData }]);
      showToast(`Supplier "${sup.name}" added successfully!`, 'success');
      return true;
    } catch (e) {
      console.error(e);
      showToast('Network error: supplier creation failed.', 'danger');
      return false;
    }
  };

  const updateSupplier = async (id, fields) => {
    try {
      const supData = { name: fields.name, contact: fields.contact, email: fields.email, phone: fields.phone, status: fields.status };
      await updateDoc(doc(db, 'suppliers', id), supData);
      setSuppliers((prev) => prev.map((s) => (s.id === id ? { id, ...supData } : s)));
      showToast('Supplier records updated', 'success');
      return true;
    } catch (e) {
      console.error(e);
      showToast('Network error: supplier update failed.', 'danger');
      return false;
    }
  };

  const deleteSupplier = async (id) => {
    const sup = suppliers.find((s) => s.id === id);
    if (!sup) return false;
    
    if (products.find(p => p.supplier.toLowerCase() === sup.name.toLowerCase())) {
      showToast(`Cannot delete supplier '${sup.name}'. Active products are sourced from them!`, 'danger');
      return false;
    }

    try {
      await deleteDoc(doc(db, 'suppliers', id));
      setSuppliers((prev) => prev.filter((s) => s.id !== id));
      showToast(`Supplier "${sup.name}" removed`, 'warning');
      return true;
    } catch (e) {
      console.error(e);
      showToast('Network error: supplier deletion failed.', 'danger');
      return false;
    }
  };

  const resetDatabase = async () => {
    showToast('Database reset via UI is disabled in Firebase mode. Manage via Firebase Console.', 'warning');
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
