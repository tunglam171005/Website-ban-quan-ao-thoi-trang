const db = require('../config/db');
const bcrypt = require('bcryptjs');

// ─── THỐNG KÊ TỔNG QUAN ─────────────────────────────────────
const getDashboard = async (req, res) => {
  try {
    const [[revenue]]   = await db.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE order_status NOT IN ('cancelled')");
    const [[orders]]    = await db.query("SELECT COUNT(*) AS total FROM orders");
    const [[users]]     = await db.query("SELECT COUNT(*) AS total FROM users WHERE role='customer'");
    const [[products]]  = await db.query("SELECT COUNT(*) AS total FROM products WHERE is_active=TRUE");
    const [[pending]]   = await db.query("SELECT COUNT(*) AS total FROM orders WHERE order_status='pending'");

    // Doanh thu 7 ngày gần nhất
    const [revenueChart] = await db.query(`
      SELECT DATE(created_at) AS date, SUM(total_amount) AS revenue, COUNT(*) AS orders
      FROM orders
      WHERE order_status NOT IN ('cancelled') AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);

    // Top sản phẩm bán chạy
    const [topProducts] = await db.query(`
      SELECT p.name, p.main_image, SUM(oi.quantity) AS sold, SUM(oi.total_price) AS revenue
      FROM order_items oi
      JOIN products p ON p.id = oi.product_id
      JOIN orders o ON o.id = oi.order_id
      WHERE o.order_status != 'cancelled'
      GROUP BY p.id
      ORDER BY sold DESC
      LIMIT 5
    `);

    res.json({
      success: true,
      data: {
        stats: {
          revenue: revenue.total,
          orders: orders.total,
          users: users.total,
          products: products.total,
          pending_orders: pending.total
        },
        revenueChart,
        topProducts
      }
    });
  } catch (err) {
    console.error('getDashboard error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── QUẢN LÝ SẢN PHẨM ───────────────────────────────────────
const getAdminProducts = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, category } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let conditions = [];
    let params = [];
    if (search) { conditions.push('p.name LIKE ?'); params.push(`%${search}%`); }
    if (category) { conditions.push('p.category_id = ?'); params.push(category); }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM products p ${where}`, params);
    const [products] = await db.query(`
      SELECT p.*, c.name AS category_name
      FROM products p LEFT JOIN categories c ON p.category_id = c.id
      ${where} ORDER BY p.created_at DESC LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    res.json({ success: true, data: products, pagination: { total, page: parseInt(page), total_pages: Math.ceil(total / parseInt(limit)) } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

const createProduct = async (req, res) => {
  try {
    const { category_id, name, description, price, sale_price, stock_quantity, main_image, is_featured, is_bestseller, variants } = req.body;
    const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim() + '-' + Date.now();

    const [result] = await db.query(`
      INSERT INTO products (category_id, name, slug, description, price, sale_price, stock_quantity, main_image, is_featured, is_bestseller)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [category_id, name, slug, description, price, sale_price || null, stock_quantity || 0, main_image || null, is_featured || false, is_bestseller || false]);

    const productId = result.insertId;

    if (variants && variants.length > 0) {
      for (const v of variants) {
        await db.query(
          'INSERT INTO product_variants (product_id, size, color, color_code, stock) VALUES (?, ?, ?, ?, ?)',
          [productId, v.size, v.color, v.color_code || null, v.stock || 0]
        );
      }
    }

    res.status(201).json({ success: true, message: 'Thêm sản phẩm thành công!', id: productId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { category_id, name, description, price, sale_price, stock_quantity, main_image, is_featured, is_bestseller, is_active } = req.body;

    await db.query(`
      UPDATE products SET category_id=?, name=?, description=?, price=?, sale_price=?,
        stock_quantity=?, main_image=?, is_featured=?, is_bestseller=?, is_active=?
      WHERE id=?
    `, [category_id, name, description, price, sale_price || null, stock_quantity, main_image, is_featured, is_bestseller, is_active !== false, id]);

    res.json({ success: true, message: 'Cập nhật sản phẩm thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('UPDATE products SET is_active = FALSE WHERE id = ?', [id]);
    res.json({ success: true, message: 'Đã xóa sản phẩm.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── QUẢN LÝ ĐƠN HÀNG ───────────────────────────────────────
const getAdminOrders = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let conditions = [];
    let params = [];
    if (status) { conditions.push('o.order_status = ?'); params.push(status); }
    if (search) { conditions.push('(o.order_code LIKE ? OR o.full_name LIKE ? OR o.phone LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM orders o ${where}`, params);
    const [orders] = await db.query(`
      SELECT o.*, COUNT(oi.id) AS item_count
      FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
      ${where} GROUP BY o.id ORDER BY o.created_at DESC LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    res.json({ success: true, data: orders, pagination: { total, page: parseInt(page), total_pages: Math.ceil(total / parseInt(limit)) } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status))
      return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ.' });

    const timeField = { confirmed: 'confirmed_at', shipping: 'shipped_at', delivered: 'delivered_at', cancelled: 'cancelled_at' }[status];
    const timeUpdate = timeField ? `, ${timeField} = NOW()` : '';
    await db.query(`UPDATE orders SET order_status = ? ${timeUpdate} WHERE id = ?`, [status, id]);

    res.json({ success: true, message: 'Cập nhật trạng thái thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

const getAdminOrderDetail = async (req, res) => {
  try {
    const [[order]] = await db.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!order) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
    const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    res.json({ success: true, data: { ...order, items } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── QUẢN LÝ NGƯỜI DÙNG ─────────────────────────────────────
const getAdminUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let where = "WHERE role = 'customer'";
    let params = [];
    if (search) { where += ' AND (full_name LIKE ? OR email LIKE ? OR phone LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }

    const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM users ${where}`, params);
    const [users] = await db.query(`
      SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at,
             COUNT(o.id) AS order_count, COALESCE(SUM(o.total_amount),0) AS total_spent
      FROM users u LEFT JOIN orders o ON o.user_id = u.id
      ${where} GROUP BY u.id ORDER BY u.created_at DESC LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    res.json({ success: true, data: users, pagination: { total, page: parseInt(page), total_pages: Math.ceil(total / parseInt(limit)) } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('UPDATE users SET is_active = NOT is_active WHERE id = ? AND role != "admin"', [id]);
    res.json({ success: true, message: 'Cập nhật trạng thái tài khoản thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

module.exports = { getDashboard, getAdminProducts, createProduct, updateProduct, deleteProduct, getAdminOrders, updateOrderStatus, getAdminOrderDetail, getAdminUsers, toggleUserStatus };
