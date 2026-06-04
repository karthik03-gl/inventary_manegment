import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "inventory.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def get_db_direct():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db(force_reset=False):
    conn = get_db_direct()
    cursor = conn.cursor()

    if force_reset:
        cursor.execute("DROP TABLE IF EXISTS transactions")
        cursor.execute("DROP TABLE IF EXISTS products")
        cursor.execute("DROP TABLE IF EXISTS suppliers")
        cursor.execute("DROP TABLE IF EXISTS categories")
        cursor.execute("DROP TABLE IF EXISTS users")

    # Create tables
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        username TEXT UNIQUE,
        email TEXT PRIMARY KEY,
        password TEXT,
        role TEXT
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT UNIQUE,
        description TEXT,
        code TEXT
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS suppliers (
        id TEXT PRIMARY KEY,
        name TEXT UNIQUE,
        contact TEXT,
        email TEXT,
        phone TEXT,
        status TEXT
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT,
        sku TEXT UNIQUE,
        category TEXT,
        supplier TEXT,
        price REAL,
        stock INTEGER,
        threshold INTEGER,
        description TEXT
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        productId TEXT,
        productName TEXT,
        sku TEXT,
        type TEXT,
        quantity INTEGER,
        date TEXT,
        reason TEXT,
        notes TEXT
    )
    """)

    # Seed data if empty
    # Users
    cursor.execute("SELECT COUNT(*) FROM users")
    if cursor.fetchone()[0] == 0:
        cursor.execute("INSERT INTO users VALUES (?, ?, ?, ?)", ("Admin Apex", "admin@apex.com", "password", "Administrator"))

    # Categories
    cursor.execute("SELECT COUNT(*) FROM categories")
    if cursor.fetchone()[0] == 0:
        categories = [
            ("cat-1", "Electronics", "Computers, screens, peripherals and smart gadgets", "ELEC"),
            ("cat-2", "Office Supplies", "Stationery, paper products, pens and packaging utilities", "OFFS"),
            ("cat-3", "Furniture", "Desks, ergonomic chairs, file cabinets and lounge sets", "FURN"),
            ("cat-4", "Apparel", "Company shirts, caps, jackets and promotional outerwear", "APPR"),
            ("cat-5", "Packaging", "Cardboard boxes, shipping tape, bubble wrap and envelopes", "PACK"),
        ]
        cursor.executemany("INSERT INTO categories VALUES (?, ?, ?, ?)", categories)

    # Suppliers
    cursor.execute("SELECT COUNT(*) FROM suppliers")
    if cursor.fetchone()[0] == 0:
        suppliers = [
            ("sup-1", "Tech Solutions Inc.", "John Doe", "john@techsolutions.com", "+1 (555) 0199", "Active"),
            ("sup-2", "Office Depot Ltd.", "Jane Smith", "jane@officedepot.com", "+1 (555) 0143", "Active"),
            ("sup-3", "Luxe Woods Co.", "Robert Johnson", "robert@luxewoods.com", "+1 (555) 0122", "Active"),
            ("sup-4", "Global Fabrics LLC", "Emily Davis", "emily@globalfabrics.com", "+1 (555) 0187", "Active"),
        ]
        cursor.executemany("INSERT INTO suppliers VALUES (?, ?, ?, ?, ?, ?)", suppliers)

    # Products
    cursor.execute("SELECT COUNT(*) FROM products")
    if cursor.fetchone()[0] == 0:
        products = [
            ("prod-1", "MacBook Pro 16\"", "TECH-MBP16", "Electronics", "Tech Solutions Inc.", 2499.00, 15, 5, "Apple M3 Pro chip, 18GB Unified Memory, 512GB SSD storage."),
            ("prod-2", "Dell UltraSharp 27\"", "TECH-DEL27", "Electronics", "Tech Solutions Inc.", 499.00, 8, 10, "4K USB-C Hub Monitor with color calibration and IPS Black panel."),
            ("prod-3", "Ergonomic Office Chair", "FURN-ERGO", "Furniture", "Luxe Woods Co.", 349.00, 4, 6, "Full mesh back, adjustable armrests, lumbar support and seat depth."),
            ("prod-4", "Standing Desk (Motorized)", "FURN-STAND", "Furniture", "Luxe Woods Co.", 599.00, 12, 3, "Dual motor, digital controller with 3 height presets and anti-collision."),
            ("prod-5", "Premium Hardcover Notebook", "OFF-NOTE", "Office Supplies", "Office Depot Ltd.", 12.99, 85, 20, "Dotted pages, 120gsm ink-proof paper, expandable inner pocket."),
            ("prod-6", "Gel Ink Pens (Box of 12)", "OFF-PENS", "Office Supplies", "Office Depot Ltd.", 15.50, 120, 15, "Fine point 0.5mm black gel ink pens for smudge-free write flow."),
            ("prod-7", "Branded Cotton T-Shirt", "APP-TSHIRT", "Apparel", "Global Fabrics LLC", 25.00, 0, 10, "100% organic cotton promotional crewneck shirt with embroidered chest logo."),
            ("prod-8", "Mailing Boxes (Pack of 50)", "PKG-BOX50", "Packaging", "Office Depot Ltd.", 45.00, 30, 8, "12x9x6 inch recycled cardboard boxes for shipping small parcels."),
        ]
        cursor.executemany("INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", products)

    # Transactions
    cursor.execute("SELECT COUNT(*) FROM transactions")
    if cursor.fetchone()[0] == 0:
        transactions = [
            ("t-1", "prod-1", "MacBook Pro 16\"", "TECH-MBP16", "Stock In", 10, "2026-05-25T10:30:00Z", "Initial procurement", "Supplier delivery"),
            ("t-2", "prod-3", "Ergonomic Office Chair", "FURN-ERGO", "Stock Out", 2, "2026-05-26T14:15:00Z", "Sale order", "Order #ORD-9821"),
            ("t-3", "prod-7", "Branded Cotton T-Shirt", "APP-TSHIRT", "Adjustment", -10, "2026-05-27T09:00:00Z", "Damaged goods write-off", "Water damage in warehouse section B"),
            ("t-4", "prod-5", "Premium Hardcover Notebook", "OFF-NOTE", "Stock In", 50, "2026-05-27T16:45:00Z", "Restock order", "Monthly office supply replenishment"),
            ("t-5", "prod-2", "Dell UltraSharp 27\"", "TECH-DEL27", "Stock Out", 5, "2026-05-28T11:20:00Z", "Sale order", "Order #ORD-9844"),
        ]
        cursor.executemany("INSERT INTO transactions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", transactions)

    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
    print("Database initialized successfully.")
