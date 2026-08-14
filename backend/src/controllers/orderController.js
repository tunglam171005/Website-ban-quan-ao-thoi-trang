const db = require('../config/db');

// ─── Tạo mã đơn hàng ────────────────────────────────────────
const generateOrderCode = () => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `FS${timestamp}${random}`;
};

// ─── TẠO ĐƠN HÀNG ───────────────────────────────────────────
const createOrder = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const { full_name, phone, address, city, note, payment_method, coupon_code, items } = req.body;

    if (!full_name || !phone || !address || !items || !items.length)
      return res.status(400).json({ success: false, message: 'Thiếu thông tin đơn hàng.' });

    // Tính toán giá
    let subtotal = 0;
    const orderItemsData = [];

    for (const item of items) {
      const [[product]] = await conn.query(
        'SELECT id, name, price, sale_price, main_image FROM products WHERE id = ? AND is_active = TRUE',
        [item.product_id]
      );
      if (!product) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: `Sản phẩm ID ${item.product_id} không tồn tại.` });
      }

      let size = null, color = null;
      if (item.variant_id) {
        const [[variant]] = await conn.query(
          'SELECT size, color, stock FROM product_variants WHERE id = ?',
          [item.variant_id]
        );
        if (variant) { size = variant.size; color = variant.color; }
      }

      const unitPrice = product.sale_price || product.price;
      const totalPrice = unitPrice * item.quantity;
      subtotal += totalPrice;

      orderItemsData.push({
        product_id: product.id,
        product_name: product.name,
        product_image: product.main_image,
        size, color,
        quantity: item.quantity,
        unit_price: unitPrice,
        total_price: totalPrice
      });
    }

    // Tính giảm giá coupon
    let discountAmount = 0;
    if (coupon_code) {
      const [[coupon]] = await conn.query(`
        SELECT * FROM coupons
        WHERE code = ? AND is_active = TRUE
          AND (expires_at IS NULL OR expires_at > NOW())
          AND used_count < max_uses
      `, [coupon_code]);

      if (coupon && subtotal >= coupon.min_order_value) {
        if (coupon.discount_type === 'percentage') {
          discountAmount = subtotal * coupon.discount_value / 100;
          if (coupon.max_discount) discountAmount = Math.min(discountAmount, coupon.max_discount);
        } else {
          discountAmount = coupon.discount_value;
        }
        discountAmount = Math.round(discountAmount);
        await conn.query('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [coupon.id]);
      }
    }

    const shippingFee = 30000;
    const totalAmount = subtotal - discountAmount + shippingFee;
    const orderCode = generateOrderCode();

    // Tạo đơn hàng
    const [orderResult] = await conn.query(`
      INSERT INTO orders (user_id, order_code, full_name, phone, address, city, note,
        subtotal, discount_amount, shipping_fee, total_amount, coupon_code, payment_method)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [req.user?.id || null, orderCode, full_name, phone, address, city || null, note || null,
        subtotal, discountAmount, shippingFee, totalAmount, coupon_code || null, payment_method || 'cod']);

    const orderId = orderResult.insertId;

    // Tạo order items
    for (const item of orderItemsData) {
      await conn.query(`
        INSERT INTO order_items (order_id, product_id, product_name, product_image, size, color, quantity, unit_price, total_price)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [orderId, item.product_id, item.product_name, item.product_image,
          item.size, item.color, item.quantity, item.unit_price, item.total_price]);

      // Tăng sold_count
      await conn.query(
        'UPDATE products SET sold_count = sold_count + ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    // Xóa giỏ hàng nếu user đăng nhập
    if (req.user?.id) {
      const [[cart]] = await conn.query('SELECT id FROM cart WHERE user_id = ?', [req.user.id]);
      if (cart) await conn.query('DELETE FROM cart_items WHERE cart_id = ?', [cart.id]);
    }

    await conn.commit();

    res.status(201).json({
      success: true,
      message: 'Đặt hàng thành công!',
      data: { order_id: orderId, order_code: orderCode, total_amount: totalAmount }
    });
  } catch (err) {
    await conn.rollback();
    console.error('createOrder error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  } finally {
    conn.release();
  }
};

// ─── LỊCH SỬ ĐƠN HÀNG ──────────────────────────────────────
const getMyOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let conditions = ['o.user_id = ?'];
    let params = [req.user.id];
    if (status) { conditions.push('o.order_status = ?'); params.push(status); }

    const where = 'WHERE ' + conditions.join(' AND ');
    const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM orders o ${where}`, params);
    const [orders] = await db.query(`
      SELECT o.id, o.order_code, o.total_amount, o.order_status, o.payment_method,
             o.payment_status, o.created_at,
             COUNT(oi.id) AS item_count
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      ${where}
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    res.json({ success: true, data: orders, pagination: { total, page: parseInt(page), limit: parseInt(limit), total_pages: Math.ceil(total / parseInt(limit)) } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── CHI TIẾT ĐƠN HÀNG ──────────────────────────────────────
const getOrderDetail = async (req, res) => {
  try {
    const { code } = req.params;
    const [[order]] = await db.query(
      'SELECT * FROM orders WHERE order_code = ? AND user_id = ?',
      [code, req.user.id]
    );
    if (!order) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });

    const [items] = await db.query(
      'SELECT * FROM order_items WHERE order_id = ?', [order.id]
    );
    res.json({ success: true, data: { ...order, items } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── HỦY ĐƠN HÀNG ───────────────────────────────────────────
const cancelOrder = async (req, res) => {
  try {
    const { code } = req.params;
    const { reason } = req.body;
    const [[order]] = await db.query(
      'SELECT * FROM orders WHERE order_code = ? AND user_id = ?', [code, req.user.id]
    );
    if (!order) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
    if (!['pending', 'confirmed'].includes(order.order_status))
      return res.status(400).json({ success: false, message: 'Không thể hủy đơn hàng ở trạng thái này.' });

    await db.query(
      "UPDATE orders SET order_status='cancelled', cancelled_at=NOW(), cancel_reason=? WHERE id=?",
      [reason || 'Khách hàng hủy', order.id]
    );
    res.json({ success: true, message: 'Đã hủy đơn hàng.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

module.exports = { createOrder, getMyOrders, getOrderDetail, cancelOrder };
