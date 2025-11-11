const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Helper function to promisify database queries
const dbAll = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const dbRun = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const dbGet = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Dashboard stats
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const totalOrders = await dbGet('SELECT COUNT(*) as count FROM orders');
    const totalRevenue = await dbGet('SELECT SUM(total_amount) as total FROM orders WHERE status = "completed"');
    const activeOrders = await dbGet('SELECT COUNT(*) as count FROM orders WHERE status IN ("pending", "preparing")');
    const availableTables = await dbGet('SELECT COUNT(*) as count FROM tables WHERE status = "available"');
    
    res.json({
      totalOrders: totalOrders.count,
      totalRevenue: totalRevenue.total || 0,
      activeOrders: activeOrders.count,
      availableTables: availableTables.count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Recent orders for dashboard
app.get('/api/dashboard/recent-orders', async (req, res) => {
  try {
    const orders = await dbAll(`
      SELECT o.*, t.table_number, s.name as staff_name
      FROM orders o
      LEFT JOIN tables t ON o.table_id = t.id
      LEFT JOIN staff s ON o.staff_id = s.id
      ORDER BY o.created_at DESC
      LIMIT 10
    `);
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Revenue by day for charts
app.get('/api/dashboard/revenue-chart', async (req, res) => {
  try {
    const data = await dbAll(`
      SELECT DATE(created_at) as date, SUM(total_amount) as revenue
      FROM orders
      WHERE status = 'completed' AND created_at >= date('now', '-7 days')
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Categories
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await dbAll('SELECT * FROM categories ORDER BY name');
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/categories', async (req, res) => {
  try {
    const { name, description } = req.body;
    const result = await dbRun('INSERT INTO categories (name, description) VALUES (?, ?)', [name, description]);
    res.json({ id: result.id, name, description });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Menu Items
app.get('/api/menu', async (req, res) => {
  try {
    const items = await dbAll(`
      SELECT m.*, c.name as category_name
      FROM menu_items m
      LEFT JOIN categories c ON m.category_id = c.id
      ORDER BY m.name
    `);
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/menu', async (req, res) => {
  try {
    const { name, description, price, category_id, available } = req.body;
    const result = await dbRun(
      'INSERT INTO menu_items (name, description, price, category_id, available) VALUES (?, ?, ?, ?, ?)',
      [name, description, price, category_id, available !== undefined ? available : 1]
    );
    res.json({ id: result.id, ...req.body });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/menu/:id', async (req, res) => {
  try {
    const { name, description, price, category_id, available } = req.body;
    await dbRun(
      'UPDATE menu_items SET name = ?, description = ?, price = ?, category_id = ?, available = ? WHERE id = ?',
      [name, description, price, category_id, available, req.params.id]
    );
    res.json({ id: req.params.id, ...req.body });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/menu/:id', async (req, res) => {
  try {
    await dbRun('DELETE FROM menu_items WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Tables
app.get('/api/tables', async (req, res) => {
  try {
    const tables = await dbAll('SELECT * FROM tables ORDER BY table_number');
    res.json(tables);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/tables/:id', async (req, res) => {
  try {
    const { status } = req.body;
    await dbRun('UPDATE tables SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ id: req.params.id, status });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tables', async (req, res) => {
  try {
    const { table_number, capacity, status } = req.body;
    const result = await dbRun(
      'INSERT INTO tables (table_number, capacity, status) VALUES (?, ?, ?)',
      [table_number, capacity, status || 'available']
    );
    res.json({ id: result.id, ...req.body });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Staff
app.get('/api/staff', async (req, res) => {
  try {
    const staff = await dbAll('SELECT * FROM staff ORDER BY name');
    res.json(staff);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/staff', async (req, res) => {
  try {
    const { name, role, email, phone, hire_date } = req.body;
    const result = await dbRun(
      'INSERT INTO staff (name, role, email, phone, hire_date) VALUES (?, ?, ?, ?, ?)',
      [name, role, email, phone, hire_date]
    );
    res.json({ id: result.id, ...req.body });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/staff/:id', async (req, res) => {
  try {
    const { name, role, email, phone, hire_date } = req.body;
    await dbRun(
      'UPDATE staff SET name = ?, role = ?, email = ?, phone = ?, hire_date = ? WHERE id = ?',
      [name, role, email, phone, hire_date, req.params.id]
    );
    res.json({ id: req.params.id, ...req.body });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/staff/:id', async (req, res) => {
  try {
    await dbRun('DELETE FROM staff WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Orders
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await dbAll(`
      SELECT o.*, t.table_number, s.name as staff_name
      FROM orders o
      LEFT JOIN tables t ON o.table_id = t.id
      LEFT JOIN staff s ON o.staff_id = s.id
      ORDER BY o.created_at DESC
    `);
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/orders/:id', async (req, res) => {
  try {
    const order = await dbGet(`
      SELECT o.*, t.table_number, s.name as staff_name
      FROM orders o
      LEFT JOIN tables t ON o.table_id = t.id
      LEFT JOIN staff s ON o.staff_id = s.id
      WHERE o.id = ?
    `, [req.params.id]);
    
    const items = await dbAll(`
      SELECT oi.*, m.name as item_name
      FROM order_items oi
      JOIN menu_items m ON oi.menu_item_id = m.id
      WHERE oi.order_id = ?
    `, [req.params.id]);
    
    res.json({ ...order, items });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const { table_id, staff_id, items, notes } = req.body;
    
    // Calculate total
    let total = 0;
    for (const item of items) {
      const menuItem = await dbGet('SELECT price FROM menu_items WHERE id = ?', [item.menu_item_id]);
      total += menuItem.price * item.quantity;
    }
    
    // Create order
    const orderResult = await dbRun(
      'INSERT INTO orders (table_id, staff_id, total_amount, notes, status) VALUES (?, ?, ?, ?, ?)',
      [table_id, staff_id, total, notes, 'pending']
    );
    
    // Add order items
    for (const item of items) {
      const menuItem = await dbGet('SELECT price FROM menu_items WHERE id = ?', [item.menu_item_id]);
      await dbRun(
        'INSERT INTO order_items (order_id, menu_item_id, quantity, price, notes) VALUES (?, ?, ?, ?, ?)',
        [orderResult.id, item.menu_item_id, item.quantity, menuItem.price, item.notes || '']
      );
    }
    
    // Update table status
    await dbRun('UPDATE tables SET status = ? WHERE id = ?', ['occupied', table_id]);
    
    res.json({ id: orderResult.id, total_amount: total });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/orders/:id', async (req, res) => {
  try {
    const { status } = req.body;
    await dbRun('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, req.params.id]);
    
    // If order is completed, make table available
    if (status === 'completed') {
      const order = await dbGet('SELECT table_id FROM orders WHERE id = ?', [req.params.id]);
      if (order.table_id) {
        await dbRun('UPDATE tables SET status = ? WHERE id = ?', ['available', order.table_id]);
      }
    }
    
    res.json({ id: req.params.id, status });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
