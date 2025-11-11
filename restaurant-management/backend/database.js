const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'restaurant.db');
const db = new sqlite3.Database(dbPath);

// Initialize database schema
db.serialize(() => {
  // Categories table
  db.run(`CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Menu items table
  db.run(`CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    category_id INTEGER,
    image_url TEXT,
    available BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id)
  )`);

  // Tables table
  db.run(`CREATE TABLE IF NOT EXISTS tables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_number INTEGER NOT NULL UNIQUE,
    capacity INTEGER NOT NULL,
    status TEXT DEFAULT 'available',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Staff table
  db.run(`CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    hire_date DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Orders table
  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_id INTEGER,
    staff_id INTEGER,
    status TEXT DEFAULT 'pending',
    total_amount REAL DEFAULT 0,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (table_id) REFERENCES tables(id),
    FOREIGN KEY (staff_id) REFERENCES staff(id)
  )`);

  // Order items table
  db.run(`CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    menu_item_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
  )`);

  // Seed initial data
  db.get("SELECT COUNT(*) as count FROM categories", (err, row) => {
    if (row.count === 0) {
      const categories = [
        ['Appetizers', 'Start your meal with these delicious options'],
        ['Main Course', 'Hearty and satisfying main dishes'],
        ['Desserts', 'Sweet treats to end your meal'],
        ['Beverages', 'Refreshing drinks and beverages'],
        ['Salads', 'Fresh and healthy salad options']
      ];
      
      const stmt = db.prepare("INSERT INTO categories (name, description) VALUES (?, ?)");
      categories.forEach(cat => stmt.run(cat));
      stmt.finalize();
    }
  });

  db.get("SELECT COUNT(*) as count FROM menu_items", (err, row) => {
    if (row.count === 0) {
      const menuItems = [
        ['Caesar Salad', 'Fresh romaine lettuce with parmesan and croutons', 8.99, 5, 1],
        ['Bruschetta', 'Toasted bread with tomatoes and basil', 6.99, 1, 1],
        ['Grilled Salmon', 'Fresh Atlantic salmon with herbs', 24.99, 2, 1],
        ['Beef Steak', 'Premium cut ribeye steak', 32.99, 2, 1],
        ['Margherita Pizza', 'Classic pizza with tomato and mozzarella', 14.99, 2, 1],
        ['Tiramisu', 'Classic Italian dessert', 7.99, 3, 1],
        ['Chocolate Cake', 'Rich chocolate layer cake', 6.99, 3, 1],
        ['Fresh Orange Juice', 'Freshly squeezed orange juice', 4.99, 4, 1],
        ['Cappuccino', 'Italian coffee with steamed milk', 3.99, 4, 1],
        ['Greek Salad', 'Mediterranean salad with feta cheese', 9.99, 5, 1]
      ];
      
      const stmt = db.prepare("INSERT INTO menu_items (name, description, price, category_id, available) VALUES (?, ?, ?, ?, ?)");
      menuItems.forEach(item => stmt.run(item));
      stmt.finalize();
    }
  });

  db.get("SELECT COUNT(*) as count FROM tables", (err, row) => {
    if (row.count === 0) {
      const tables = [
        [1, 2, 'available'],
        [2, 4, 'available'],
        [3, 4, 'available'],
        [4, 6, 'available'],
        [5, 2, 'available'],
        [6, 8, 'available'],
        [7, 4, 'available'],
        [8, 2, 'available']
      ];
      
      const stmt = db.prepare("INSERT INTO tables (table_number, capacity, status) VALUES (?, ?, ?)");
      tables.forEach(table => stmt.run(table));
      stmt.finalize();
    }
  });

  db.get("SELECT COUNT(*) as count FROM staff", (err, row) => {
    if (row.count === 0) {
      const staff = [
        ['John Smith', 'Manager', 'john@restaurant.com', '555-0101', '2023-01-15'],
        ['Sarah Johnson', 'Chef', 'sarah@restaurant.com', '555-0102', '2023-02-01'],
        ['Mike Davis', 'Waiter', 'mike@restaurant.com', '555-0103', '2023-03-10'],
        ['Emily Brown', 'Waitress', 'emily@restaurant.com', '555-0104', '2023-03-15'],
        ['David Wilson', 'Sous Chef', 'david@restaurant.com', '555-0105', '2023-04-01']
      ];
      
      const stmt = db.prepare("INSERT INTO staff (name, role, email, phone, hire_date) VALUES (?, ?, ?, ?, ?)");
      staff.forEach(s => stmt.run(s));
      stmt.finalize();
    }
  });
});

module.exports = db;
