const db = require('../config/db');

// ─── helper: lấy hoặc tạo cart ──────────────────────────────
const getOrCreateCart = async (userId) => {
  let [rows] = await db.query('SELECT id FROM cart WHERE user_id = ?', [userId]);
  if (rows.length === 0) {
    const [result] = await db.query('INSERT INTO cart (user_id) VALUES (?)', [userId]);
    return result.insertId;
  }
  return rows[0].id;
};

// ─── LẤY GIỎ HÀNG ───────────────────────────────────────────
const getCart = async (req, res) => {
  try {
    const cartId = await getOrCreateCart(req.user.id);
    const [items] = await db.query(`
      SELECT ci.id, ci.quantity,
             p.id AS product_id, p.name, p.slug, p.main_image,
             p.price, p.sale_price,
             pv.id AS variant_id, pv.size, pv.color, pv.stock
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      LEFT JOIN product_variants pv ON ci.variant_id = pv.id
      WHERE ci.cart_id = ?
    `, [cartId]);

    const total = items.reduce((sum, item) => {
      const price = item.sale_price || item.price;
      return sum + price * item.quantity;
    }, 0);

    res.json({ success: true, data: { items, total, count: items.length } });
  } catch (err) {
    console.error('getCart error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── THÊM VÀO GIỎ ───────────────────────────────────────────
const addToCart = async (req, res) => {
  try {
    const { product_id, variant_id, quantity = 1 } = req.body;

    if (!product_id)
      return res.status(400).json({ success: false, message: 'Thiếu product_id.' });

    // Kiểm tra sản phẩm tồn tại
    const [products] = await db.query('SELECT id, is_active FROM products WHERE id = ?', [product_id]);
    if (!products.length || !products[0].is_active)
      return res.status(404).json({ success: false, message: 'Sản phẩm không tồn tại.' });

    const cartId = await getOrCreateCart(req.user.id);

    // Kiểm tra đã có trong giỏ chưa
    const variantCond = variant_id ? 'AND ci.variant_id = ?' : 'AND ci.variant_id IS NULL';
    const variantParam = variant_id ? [cartId, product_id, variant_id] : [cartId, product_id];
    const [existing] = await db.query(
      `SELECT id, quantity FROM cart_items ci WHERE ci.cart_id = ? AND ci.product_id = ? ${variantCond}`,
      variantParam
    );

    if (existing.length > 0) {
      await db.query(
        'UPDATE cart_items SET quantity = quantity + ? WHERE id = ?',
        [quantity, existing[0].id]
      );
    } else {
      await db.query(
        'INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)',
        [cartId, product_id, variant_id || null, quantity]
      );
    }

    res.json({ success: true, message: 'Đã thêm vào giỏ hàng!' });
  } catch (err) {
    console.error('addToCart error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── CẬP NHẬT SỐ LƯỢNG ──────────────────────────────────────
const updateCartItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity < 1)
      return res.status(400).json({ success: false, message: 'Số lượng không hợp lệ.' });

    await db.query(`
      UPDATE cart_items ci
      JOIN cart c ON ci.cart_id = c.id
      SET ci.quantity = ?
      WHERE ci.id = ? AND c.user_id = ?
    `, [quantity, id, req.user.id]);

    res.json({ success: true, message: 'Đã cập nhật giỏ hàng.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── XÓA KHỎI GIỎ ───────────────────────────────────────────
const removeCartItem = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query(`
      DELETE ci FROM cart_items ci
      JOIN cart c ON ci.cart_id = c.id
      WHERE ci.id = ? AND c.user_id = ?
    `, [id, req.user.id]);

    res.json({ success: true, message: 'Đã xóa sản phẩm khỏi giỏ.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── XÓA TOÀN BỘ GIỎ ───────────────────────────────────────
const clearCart = async (req, res) => {
  try {
    const [cart] = await db.query('SELECT id FROM cart WHERE user_id = ?', [req.user.id]);
    if (cart.length > 0) {
      await db.query('DELETE FROM cart_items WHERE cart_id = ?', [cart[0].id]);
    }
    res.json({ success: true, message: 'Đã xóa toàn bộ giỏ hàng.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── KIỂM TRA COUPON ────────────────────────────────────────
const applyCoupon = async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    const [rows] = await db.query(`
      SELECT * FROM coupons
      WHERE code = ? AND is_active = TRUE
        AND (expires_at IS NULL OR expires_at > NOW())
        AND used_count < max_uses
    `, [code]);

    if (!rows.length)
      return res.status(404).json({ success: false, message: 'Mã giảm giá không hợp lệ hoặc đã hết hạn.' });

    const coupon = rows[0];
    if (subtotal < coupon.min_order_value)
      return res.status(400).json({
        success: false,
        message: `Đơn hàng tối thiểu ${coupon.min_order_value.toLocaleString('vi-VN')}đ để dùng mã này.`
      });

    let discount = 0;
    if (coupon.discount_type === 'percentage') {
      discount = subtotal * coupon.discount_value / 100;
      if (coupon.max_discount) discount = Math.min(discount, coupon.max_discount);
    } else {
      discount = coupon.discount_value;
    }

    res.json({ success: true, discount: Math.round(discount), coupon });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart, applyCoupon };
