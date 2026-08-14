const db = require('../config/db');

// ─── DANH SÁCH SẢN PHẨM (filter + phân trang) ───────────────
const getProducts = async (req, res) => {
  try {
    const {
      page = 1, limit = 12,
      category, search,
      min_price, max_price,
      sort = 'newest',
      featured, bestseller
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    let conditions = ['p.is_active = TRUE'];
    let params = [];

    if (category) {
      conditions.push('c.slug = ?');
      params.push(category);
    }
    if (search) {
      conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (min_price) { conditions.push('COALESCE(p.sale_price, p.price) >= ?'); params.push(min_price); }
    if (max_price) { conditions.push('COALESCE(p.sale_price, p.price) <= ?'); params.push(max_price); }
    if (featured === 'true')   { conditions.push('p.is_featured = TRUE'); }
    if (bestseller === 'true') { conditions.push('p.is_bestseller = TRUE'); }

    const whereClause = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const sortMap = {
      newest:       'p.created_at DESC',
      price_asc:    'COALESCE(p.sale_price, p.price) ASC',
      price_desc:   'COALESCE(p.sale_price, p.price) DESC',
      bestseller:   'p.sold_count DESC',
      name_asc:     'p.name ASC',
    };
    const orderBy = sortMap[sort] || sortMap.newest;

    const countSQL = `
      SELECT COUNT(*) as total
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereClause}
    `;
    const productSQL = `
      SELECT p.id, p.name, p.slug, p.price, p.sale_price, p.main_image,
             p.is_featured, p.is_bestseller, p.sold_count,
             c.name AS category_name, c.slug AS category_slug,
             ROUND(AVG(r.rating), 1) AS avg_rating,
             COUNT(DISTINCT r.id) AS review_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN reviews r    ON r.product_id = p.id AND r.is_approved = TRUE
      ${whereClause}
      GROUP BY p.id
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;

    const [[{ total }]] = await db.query(countSQL, params);
    const [products]    = await db.query(productSQL, [...params, parseInt(limit), offset]);

    res.json({
      success: true,
      data: products,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        total_pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('getProducts error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── CHI TIẾT SẢN PHẨM ──────────────────────────────────────
const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const [rows] = await db.query(`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug,
             ROUND(AVG(r.rating), 1) AS avg_rating,
             COUNT(DISTINCT r.id) AS review_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN reviews r    ON r.product_id = p.id AND r.is_approved = TRUE
      WHERE p.slug = ? AND p.is_active = TRUE
      GROUP BY p.id
    `, [slug]);

    if (rows.length === 0)
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });

    const product = rows[0];
    // Parse images JSON
    if (typeof product.images === 'string') product.images = JSON.parse(product.images || '[]');

    // Variants
    const [variants] = await db.query(
      'SELECT * FROM product_variants WHERE product_id = ? ORDER BY size, color',
      [product.id]
    );

    // Reviews
    const [reviews] = await db.query(`
      SELECT r.*, u.full_name, u.avatar_url
      FROM reviews r JOIN users u ON r.user_id = u.id
      WHERE r.product_id = ? AND r.is_approved = TRUE
      ORDER BY r.created_at DESC LIMIT 10
    `, [product.id]);

    // Related products
    const [related] = await db.query(`
      SELECT id, name, slug, price, sale_price, main_image, is_bestseller
      FROM products
      WHERE category_id = ? AND id != ? AND is_active = TRUE
      LIMIT 4
    `, [product.category_id, product.id]);

    // Increment view count
    await db.query('UPDATE products SET view_count = view_count + 1 WHERE id = ?', [product.id]);

    res.json({ success: true, data: { ...product, variants, reviews, related } });
  } catch (err) {
    console.error('getProductBySlug error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── DANH MỤC ───────────────────────────────────────────────
const getCategories = async (req, res) => {
  try {
    const [categories] = await db.query(`
      SELECT c.*, COUNT(p.id) AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.is_active = TRUE
      GROUP BY c.id
      ORDER BY c.sort_order ASC
    `);
    res.json({ success: true, data: categories });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

// ─── THÊM ĐÁNH GIÁ ──────────────────────────────────────────
const addReview = async (req, res) => {
  try {
    const { product_id } = req.params;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5)
      return res.status(400).json({ success: false, message: 'Rating từ 1-5.' });

    await db.query(
      'INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
      [product_id, req.user.id, rating, comment]
    );
    res.status(201).json({ success: true, message: 'Cảm ơn bạn đã đánh giá!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server.' });
  }
};

module.exports = { getProducts, getProductBySlug, getCategories, addReview };
