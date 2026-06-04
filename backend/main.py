import uuid
from datetime import datetime
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
import sqlite3

from backend.database import get_db, init_db

app = FastAPI(title="ApexStock Inventory Backend", version="1.0.0")

# Enable CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
def startup_event():
    init_db()

# Helper to generate unique IDs in context style
def gen_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:6]}"

# Helper for Indian currency formatting in Python notes
def format_rupee_notes(val: float) -> str:
    s = f"{val:.2f}"
    parts = s.split(".")
    integer_part = parts[0]
    decimal_part = parts[1]
    if len(integer_part) <= 3:
        res = integer_part
    else:
        last_three = integer_part[-3:]
        remaining = integer_part[:-3]
        groups = []
        while len(remaining) > 2:
            groups.insert(0, remaining[-2:])
            remaining = remaining[:-2]
        if remaining:
            groups.insert(0, remaining)
        res = ",".join(groups) + "," + last_three
    return f"₹{res}.{decimal_part}"

# Pydantic Schemas
class UserRegister(BaseModel):
    username: str
    email: str
    password: str
    role: str

class UserLogin(BaseModel):
    email: str
    password: str

class ProductCreate(BaseModel):
    name: str
    sku: str
    category: str
    supplier: str
    price: float
    stock: int
    threshold: int
    description: Optional[str] = ""

class ProductUpdate(BaseModel):
    name: str
    sku: str
    category: str
    supplier: str
    price: float
    stock: int
    threshold: int
    description: Optional[str] = ""

class CategoryCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    code: Optional[str] = ""

class SupplierCreate(BaseModel):
    name: str
    contact: str
    email: str
    phone: str

class SupplierUpdate(BaseModel):
    name: str
    contact: str
    email: str
    phone: str
    status: str

class StockAdjust(BaseModel):
    amount: int
    type: str  # "Stock In", "Stock Out", "Adjustment"
    reason: str
    notes: Optional[str] = ""

# API Router Endpoints

# 1. AUTHENTICATION
@app.post("/api/auth/register")
def register(user: UserRegister, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    # Check email duplicate
    cursor.execute("SELECT email FROM users WHERE LOWER(email) = LOWER(?)", (user.email,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail="Email address already registered!")

    # Check username duplicate
    cursor.execute("SELECT username FROM users WHERE LOWER(username) = LOWER(?)", (user.username,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail="Username already taken!")

    # Insert user
    cursor.execute(
        "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)",
        (user.username, user.email, user.password, user.role)
    )
    db.commit()
    return {"username": user.username, "email": user.email, "role": user.role}

@app.post("/api/auth/login")
def login(creds: UserLogin, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute(
        "SELECT username, email, password, role FROM users WHERE LOWER(email) = LOWER(?) AND password = ?",
        (creds.email, creds.password)
    )
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=400, detail="Invalid email credentials or password!")
    
    return {"username": row["username"], "email": row["email"], "role": row["role"]}


# 2. PRODUCTS CRUD
@app.get("/api/products")
def get_products(db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id, name, sku, category, supplier, price, stock, threshold, description FROM products")
    rows = cursor.fetchall()
    return [dict(row) for row in rows]

@app.post("/api/products")
def add_product(prod: ProductCreate, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    # Check SKU uniqueness
    cursor.execute("SELECT id FROM products WHERE LOWER(sku) = LOWER(?)", (prod.sku,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail=f"SKU {prod.sku} already exists!")

    prod_id = gen_id("prod")
    cursor.execute(
        "INSERT INTO products (id, name, sku, category, supplier, price, stock, threshold, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (prod_id, prod.name, prod.sku, prod.category, prod.supplier, prod.price, prod.stock, prod.threshold, prod.description)
    )

    # Log opening transaction if stock > 0
    if prod.stock > 0:
        trans_id = gen_id("t")
        date_str = datetime.utcnow().isoformat() + "Z"
        cursor.execute(
            "INSERT INTO transactions (id, productId, productName, sku, type, quantity, date, reason, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (trans_id, prod_id, prod.name, prod.sku, "Stock In", prod.stock, date_str, "Initial setup", "Product created with opening stock")
        )

    db.commit()
    
    cursor.execute("SELECT id, name, sku, category, supplier, price, stock, threshold, description FROM products WHERE id = ?", (prod_id,))
    return dict(cursor.fetchone())

@app.put("/api/products/{id}")
def update_product(id: str, prod: ProductUpdate, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id, name, sku, price, stock, threshold, description FROM products WHERE id = ?", (id,))
    current_prod = cursor.fetchone()
    if not current_prod:
        raise HTTPException(status_code=404, detail="Product not found")

    # Check SKU uniqueness
    if prod.sku.lower() != current_prod["sku"].lower():
        cursor.execute("SELECT id FROM products WHERE id != ? AND LOWER(sku) = LOWER(?)", (id, prod.sku))
        if cursor.fetchone():
            raise HTTPException(status_code=400, detail=f"SKU {prod.sku} is already assigned to another product!")

    # Check stock change for manual journal logging
    difference = prod.stock - current_prod["stock"]
    if difference != 0:
        trans_id = gen_id("t")
        date_str = datetime.utcnow().isoformat() + "Z"
        trans_type = "Stock In" if difference > 0 else "Stock Out"
        cursor.execute(
            "INSERT INTO transactions (id, productId, productName, sku, type, quantity, date, reason, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (trans_id, id, prod.name, prod.sku, trans_type, abs(difference), date_str, "Manual record update", "Adjusted in product edit menu")
        )

    cursor.execute(
        "UPDATE products SET name = ?, sku = ?, category = ?, supplier = ?, price = ?, stock = ?, threshold = ?, description = ? WHERE id = ?",
        (prod.name, prod.sku, prod.category, prod.supplier, prod.price, prod.stock, prod.threshold, prod.description, id)
    )
    db.commit()

    cursor.execute("SELECT id, name, sku, category, supplier, price, stock, threshold, description FROM products WHERE id = ?", (id,))
    return dict(cursor.fetchone())

@app.delete("/api/products/{id}")
def delete_product(id: str, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT name, sku, price, stock FROM products WHERE id = ?", (id,))
    product = cursor.fetchone()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Delete product
    cursor.execute("DELETE FROM products WHERE id = ?", (id,))

    # Log transaction write-off in ledger
    trans_id = gen_id("t")
    date_str = datetime.utcnow().isoformat() + "Z"
    asset_valuation = product["price"] * product["stock"]
    notes = f"Asset value deleted: {format_rupee_notes(asset_valuation)}"
    
    cursor.execute(
        "INSERT INTO transactions (id, productId, productName, sku, type, quantity, date, reason, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (trans_id, "deleted", product["name"], product["sku"], "Adjustment", -product["stock"], date_str, "Product deleted from database", notes)
    )

    db.commit()
    return {"message": f"Product '{product['name']}' deleted successfully"}

@app.post("/api/products/{id}/adjust")
def adjust_stock(id: str, adjust: StockAdjust, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT name, sku, stock, threshold FROM products WHERE id = ?", (id,))
    product = cursor.fetchone()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    amount = adjust.amount
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than zero")

    current_stock = product["stock"]
    next_stock = current_stock

    if adjust.type == "Stock In":
        next_stock += amount
    elif adjust.type == "Stock Out":
        if current_stock < amount:
            raise HTTPException(status_code=400, detail=f"Insufficient stock! Currently available: {current_stock}")
        next_stock -= amount
    else:
        # Correction/Adjustment: amount can adjust stock upward or downward
        next_stock = max(0, current_stock + amount)
        amount = abs(amount)

    # Update stock in DB
    cursor.execute("UPDATE products SET stock = ? WHERE id = ?", (next_stock, id))

    # Log transaction
    trans_id = gen_id("t")
    date_str = datetime.utcnow().isoformat() + "Z"
    cursor.execute(
        "INSERT INTO transactions (id, productId, productName, sku, type, quantity, date, reason, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (trans_id, id, product["name"], product["sku"], adjust.type, amount, date_str, adjust.reason, adjust.notes)
    )

    db.commit()

    cursor.execute("SELECT id, name, sku, category, supplier, price, stock, threshold, description FROM products WHERE id = ?", (id,))
    return dict(cursor.fetchone())


# 3. CATEGORIES CRUD
@app.get("/api/categories")
def get_categories(db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id, name, description, code FROM categories")
    rows = cursor.fetchall()
    return [dict(row) for row in rows]

@app.post("/api/categories")
def add_category(cat: CategoryCreate, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    # Check uniqueness
    cursor.execute("SELECT id FROM categories WHERE LOWER(name) = LOWER(?)", (cat.name,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail=f"Category '{cat.name}' already exists!")

    cat_id = gen_id("cat")
    # Generate code if empty
    code = cat.code.upper() if cat.code else cat.name[:4].upper()
    
    cursor.execute(
        "INSERT INTO categories (id, name, description, code) VALUES (?, ?, ?, ?)",
        (cat_id, cat.name, cat.description, code)
    )
    db.commit()

    cursor.execute("SELECT id, name, description, code FROM categories WHERE id = ?", (cat_id,))
    return dict(cursor.fetchone())

@app.delete("/api/categories/{id}")
def delete_category(id: str, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT name FROM categories WHERE id = ?", (id,))
    cat = cursor.fetchone()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")

    # Check if category is assigned to any active products
    cursor.execute("SELECT id FROM products WHERE LOWER(category) = LOWER(?)", (cat["name"],))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail=f"Cannot delete category '{cat['name']}'. It is currently assigned to active products!")

    cursor.execute("DELETE FROM categories WHERE id = ?", (id,))
    db.commit()
    return {"message": f"Category '{cat['name']}' deleted successfully"}


# 4. SUPPLIERS CRUD
@app.get("/api/suppliers")
def get_suppliers(db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id, name, contact, email, phone, status FROM suppliers")
    rows = cursor.fetchall()
    return [dict(row) for row in rows]

@app.post("/api/suppliers")
def add_supplier(sup: SupplierCreate, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    # Check uniqueness
    cursor.execute("SELECT id FROM suppliers WHERE LOWER(name) = LOWER(?)", (sup.name,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail=f"Supplier '{sup.name}' is already registered!")

    sup_id = gen_id("sup")
    cursor.execute(
        "INSERT INTO suppliers (id, name, contact, email, phone, status) VALUES (?, ?, ?, ?, ?, ?)",
        (sup_id, sup.name, sup.contact, sup.email, sup.phone, "Active")
    )
    db.commit()

    cursor.execute("SELECT id, name, contact, email, phone, status FROM suppliers WHERE id = ?", (sup_id,))
    return dict(cursor.fetchone())

@app.put("/api/suppliers/{id}")
def update_supplier(id: str, sup: SupplierUpdate, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id FROM suppliers WHERE id = ?", (id,))
    if not cursor.fetchone():
        raise HTTPException(status_code=404, detail="Supplier not found")

    cursor.execute(
        "UPDATE suppliers SET name = ?, contact = ?, email = ?, phone = ?, status = ? WHERE id = ?",
        (sup.name, sup.contact, sup.email, sup.phone, sup.status, id)
    )
    db.commit()

    cursor.execute("SELECT id, name, contact, email, phone, status FROM suppliers WHERE id = ?", (id,))
    return dict(cursor.fetchone())

@app.delete("/api/suppliers/{id}")
def delete_supplier(id: str, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT name FROM suppliers WHERE id = ?", (id,))
    sup = cursor.fetchone()
    if not sup:
        raise HTTPException(status_code=404, detail="Supplier not found")

    # Check if assigned to any active products
    cursor.execute("SELECT id FROM products WHERE LOWER(supplier) = LOWER(?)", (sup["name"],))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail=f"Cannot delete supplier '{sup['name']}'. Active products are sourced from them!")

    cursor.execute("DELETE FROM suppliers WHERE id = ?", (id,))
    db.commit()
    return {"message": f"Supplier '{sup['name']}' deleted successfully"}


# 5. TRANSACTIONS LEDGER
@app.get("/api/transactions")
def get_transactions(db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id, productId, productName, sku, type, quantity, date, reason, notes FROM transactions ORDER BY date DESC")
    rows = cursor.fetchall()
    return [dict(row) for row in rows]


# 6. SYSTEM RESET
@app.post("/api/reset")
def reset_database():
    try:
        init_db(force_reset=True)
        return {"message": "Database reset to defaults successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Reset failed: {str(e)}")
