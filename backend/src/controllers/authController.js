const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// ─── ĐĂNG KÝ ────────────────────────────────────────────────
const register = async (req, res) => {
  try {
    const { full_name, email, password, phone } = req.body;

    if (!full_name || !email || !password)
      return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ thông tin.' });

    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0)
      return res.status(409).json({ success: false, message: 'Email đã được sử dụng.' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO users (full_name, email, password, phone) VALUES (?, ?, ?, ?)',
      [full_name, email, hashedPassword, phone || null]
    );

    const token = jwt.sign(
      { id: result.insertId, email, role: 'customer' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công!',
      token,
      user: { id: result.insertId, full_name, email, role: 'customer' }
    });
  } catch (err) {
    console.error('register error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── ĐĂNG NHẬP ──────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Vui lòng nhập email và mật khẩu.' });

    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0)
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng.' });

    const user = rows[0];
    if (!user.is_active)
      return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa.' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng.' });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      success: true,
      message: 'Đăng nhập thành công!',
      token,
      user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role, phone: user.phone, avatar_url: user.avatar_url }
    });
  } catch (err) {
    console.error('login error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── LẤY PROFILE ────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, full_name, email, phone, address, role, avatar_url, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng.' });

    res.json({ success: true, user: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── CẬP NHẬT PROFILE ───────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const { full_name, phone, address } = req.body;
    await db.query(
      'UPDATE users SET full_name=?, phone=?, address=? WHERE id=?',
      [full_name, phone, address, req.user.id]
    );
    res.json({ success: true, message: 'Cập nhật thông tin thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── ĐỔI MẬT KHẨU ───────────────────────────────────────────
const changePassword = async (req, res) => {
  try {
    const { old_password, new_password } = req.body;
    const [rows] = await db.query('SELECT password FROM users WHERE id=?', [req.user.id]);
    const isMatch = await bcrypt.compare(old_password, rows[0].password);
    if (!isMatch)
      return res.status(400).json({ success: false, message: 'Mật khẩu cũ không đúng.' });

    const hashed = await bcrypt.hash(new_password, 10);
    await db.query('UPDATE users SET password=? WHERE id=?', [hashed, req.user.id]);
    res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

module.exports = { register, login, getProfile, updateProfile, changePassword };
