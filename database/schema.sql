-- =============================================
-- FASHION STORE - DATABASE SCHEMA
-- Tech: MySQL 8.0+
-- =============================================

CREATE DATABASE IF NOT EXISTS fashionstore
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fashionstore;

-- ---------------------------------------------
-- BẢNG NGƯỜI DÙNG
-- ---------------------------------------------
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,
  phone         VARCHAR(20),
  address       TEXT,
  role          ENUM('customer','admin') DEFAULT 'customer',
  is_active     BOOLEAN DEFAULT TRUE,
  avatar_url    VARCHAR(500),
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ---------------------------------------------
-- BẢNG DANH MỤC
-- ---------------------------------------------
CREATE TABLE categories (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  slug          VARCHAR(100) NOT NULL UNIQUE,
  description   TEXT,
  image_url     VARCHAR(500),
  sort_order    INT DEFAULT 0,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------
-- BẢNG SẢN PHẨM
-- ---------------------------------------------
CREATE TABLE products (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  category_id     INT,
  name            VARCHAR(200) NOT NULL,
  slug            VARCHAR(200) NOT NULL UNIQUE,
  description     TEXT,
  price           DECIMAL(12,2) NOT NULL,
  sale_price      DECIMAL(12,2) DEFAULT NULL,
  stock_quantity  INT DEFAULT 0,
  main_image      VARCHAR(500),
  images          JSON COMMENT 'Array of image URLs',
  tags            VARCHAR(500) COMMENT 'Comma separated tags',
  is_featured     BOOLEAN DEFAULT FALSE,
  is_bestseller   BOOLEAN DEFAULT FALSE,
  is_active       BOOLEAN DEFAULT TRUE,
  sold_count      INT DEFAULT 0,
  view_count      INT DEFAULT 0,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_category (category_id),
  INDEX idx_price (price),
  INDEX idx_featured (is_featured),
  INDEX idx_bestseller (is_bestseller)
);

-- ---------------------------------------------
-- BẢNG BIẾN THỂ SẢN PHẨM (Size + Màu)
-- ---------------------------------------------
CREATE TABLE product_variants (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  product_id  INT NOT NULL,
  size        VARCHAR(10)  COMMENT 'XS, S, M, L, XL, XXL',
  color       VARCHAR(50),
  color_code  VARCHAR(7)   COMMENT 'Hex color code #FFFFFF',
  stock       INT DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE KEY uk_variant (product_id, size, color)
);

-- ---------------------------------------------
-- BẢNG MÃ GIẢM GIÁ
-- ---------------------------------------------
CREATE TABLE coupons (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  code            VARCHAR(50) NOT NULL UNIQUE,
  discount_type   ENUM('percentage','fixed') DEFAULT 'percentage',
  discount_value  DECIMAL(10,2) NOT NULL,
  min_order_value DECIMAL(12,2) DEFAULT 0,
  max_discount    DECIMAL(12,2) DEFAULT NULL COMMENT 'Cap for percentage discount',
  max_uses        INT DEFAULT 100,
  used_count      INT DEFAULT 0,
  expires_at      DATETIME,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------
-- BẢNG GIỎ HÀNG
-- ---------------------------------------------
CREATE TABLE cart (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL UNIQUE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE cart_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  cart_id     INT NOT NULL,
  product_id  INT NOT NULL,
  variant_id  INT DEFAULT NULL,
  quantity    INT NOT NULL DEFAULT 1,
  added_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cart_id)    REFERENCES cart(id)             ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)         ON DELETE CASCADE,
  FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL,
  UNIQUE KEY uk_cart_item (cart_id, product_id, variant_id)
);

-- ---------------------------------------------
-- BẢNG ĐƠN HÀNG
-- ---------------------------------------------
CREATE TABLE orders (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT DEFAULT NULL,
  order_code      VARCHAR(20) NOT NULL UNIQUE,
  full_name       VARCHAR(100) NOT NULL,
  phone           VARCHAR(20) NOT NULL,
  address         TEXT NOT NULL,
  city            VARCHAR(100),
  note            TEXT,
  subtotal        DECIMAL(12,2) NOT NULL,
  discount_amount DECIMAL(12,2) DEFAULT 0,
  shipping_fee    DECIMAL(12,2) DEFAULT 30000,
  total_amount    DECIMAL(12,2) NOT NULL,
  coupon_code     VARCHAR(50),
  payment_method  ENUM('cod','banking') DEFAULT 'cod',
  payment_status  ENUM('pending','paid','refunded') DEFAULT 'pending',
  order_status    ENUM('pending','confirmed','shipping','delivered','cancelled') DEFAULT 'pending',
  confirmed_at    DATETIME,
  shipped_at      DATETIME,
  delivered_at    DATETIME,
  cancelled_at    DATETIME,
  cancel_reason   TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user_id (user_id),
  INDEX idx_status (order_status),
  INDEX idx_created (created_at)
);

CREATE TABLE order_items (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  order_id      INT NOT NULL,
  product_id    INT DEFAULT NULL,
  product_name  VARCHAR(200) NOT NULL,
  product_image VARCHAR(500),
  size          VARCHAR(10),
  color         VARCHAR(50),
  quantity      INT NOT NULL,
  unit_price    DECIMAL(12,2) NOT NULL,
  total_price   DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- ---------------------------------------------
-- BẢNG ĐÁNH GIÁ SẢN PHẨM
-- ---------------------------------------------
CREATE TABLE reviews (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  product_id  INT NOT NULL,
  user_id     INT NOT NULL,
  order_id    INT DEFAULT NULL,
  rating      TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  is_approved BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE SET NULL
);

-- =============================================
-- DỮ LIỆU MẪU
-- =============================================

-- Admin user (password: Admin@123)
INSERT INTO users (full_name, email, password, role) VALUES
('Super Admin', 'admin@fashionstore.vn', '$2b$10$rMDFGSZNvlScvBm2jEbY5.8yMIQKPr0XqxUq.D3QmXjX8w5WIVvlS', 'admin');

-- Categories
INSERT INTO categories (name, slug, description, sort_order) VALUES
('Áo Nam',    'ao-nam',    'Áo thun, áo sơ mi, áo khoác nam', 1),
('Áo Nữ',    'ao-nu',    'Áo thun, áo sơ mi, áo kiểu nữ', 2),
('Quần Nam',  'quan-nam',  'Quần jean, quần kaki, quần short nam', 3),
('Quần Nữ',  'quan-nu',  'Quần jean, quần âu, quần short nữ', 4),
('Đầm & Váy', 'dam-vay',  'Đầm liền thân, chân váy các loại', 5),
('Phụ Kiện',  'phu-kien', 'Túi xách, thắt lưng, mũ nón', 6);

-- Coupons
INSERT INTO coupons (code, discount_type, discount_value, min_order_value, max_discount) VALUES
('WELCOME10', 'percentage', 10, 200000, 50000),
('SALE50K',   'fixed',      50000, 300000, NULL),
('FREESHIP',  'fixed',      30000, 150000, NULL),
('VIP20',     'percentage', 20, 500000, 100000);

-- Products
INSERT INTO products (category_id, name, slug, description, price, sale_price, stock_quantity, main_image, is_featured, is_bestseller) VALUES
(1, 'Áo Thun Nam Basic Oversize', 'ao-thun-nam-basic-oversize',
 'Áo thun nam form rộng oversize phong cách Hàn Quốc, chất liệu cotton 100% mềm mại, thoáng khí.',
 299000, 199000, 150,
 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800', TRUE, TRUE),

(1, 'Áo Sơ Mi Nam Linen Cao Cấp', 'ao-so-mi-nam-linen-cao-cap',
 'Áo sơ mi linen mỏng nhẹ, thoáng mát, phù hợp đi làm và dạo phố.',
 450000, NULL, 80,
 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800', TRUE, FALSE),

(2, 'Áo Thun Nữ Croptop Cotton', 'ao-thun-nu-croptop-cotton',
 'Áo croptop nữ form ngắn trẻ trung, chất cotton mềm, màu sắc đa dạng.',
 250000, 180000, 200,
 'https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?w=800', FALSE, TRUE),

(2, 'Áo Kiểu Nữ Tay Bèo Thanh Lịch', 'ao-kieu-nu-tay-beo-thanh-lich',
 'Áo kiểu nữ thiết kế tay bèo tinh tế, phù hợp đi làm và tiệc nhẹ.',
 380000, NULL, 60,
 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=800', TRUE, FALSE),

(3, 'Quần Jean Nam Slim Fit', 'quan-jean-nam-slim-fit',
 'Quần jean nam dáng slim fit ôm nhẹ, chất denim co giãn 4 chiều thoải mái.',
 550000, 420000, 100,
 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=800', FALSE, TRUE),

(4, 'Quần Jean Nữ Skinny High Waist', 'quan-jean-nu-skinny-high-waist',
 'Quần jean nữ cạp cao tôn dáng, chất liệu denim co giãn cực kỳ thoải mái.',
 480000, 360000, 120,
 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800', TRUE, TRUE),

(5, 'Đầm Hoa Nữ Nhẹ Nhàng Vintage', 'dam-hoa-nu-nhe-nhang-vintage',
 'Đầm hoa dáng A-line, chất voan mềm mại bay bổng, phong cách vintage nhẹ nhàng.',
 520000, NULL, 70,
 'https://images.unsplash.com/photo-1572804013427-4d7ca7268217?w=800', TRUE, FALSE),

(1, 'Áo Khoác Jean Nam Unisex', 'ao-khoac-jean-nam-unisex',
 'Áo khoác jean dáng rộng unisex, phong cách street style năng động.',
 650000, 520000, 45,
 'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=800', FALSE, FALSE),

(6, 'Túi Tote Canvas In Chữ', 'tui-tote-canvas-in-chu',
 'Túi tote canvas chắc chắn, thiết kế in chữ cá tính, nhiều màu lựa chọn.',
 180000, NULL, 300,
 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800', FALSE, TRUE),

(3, 'Quần Short Nam Kaki Lịch Lãm', 'quan-short-nam-kaki-lich-lam',
 'Quần short kaki nam dáng vừa, chất liệu cao cấp phù hợp đi biển và dạo phố.',
 320000, 250000, 90,
 'https://images.unsplash.com/photo-1565084888279-aca607bb7754?w=800', FALSE, TRUE);

-- Product variants
INSERT INTO product_variants (product_id, size, color, color_code, stock) VALUES
-- Product 1: Áo thun nam
(1, 'S',   'Trắng', '#FFFFFF', 20), (1, 'M',   'Trắng', '#FFFFFF', 30),
(1, 'L',   'Trắng', '#FFFFFF', 25), (1, 'XL',  'Trắng', '#FFFFFF', 15),
(1, 'S',   'Đen',   '#000000', 20), (1, 'M',   'Đen',   '#000000', 25),
(1, 'L',   'Đen',   '#000000', 20), (1, 'XL',  'Đen',   '#000000', 10),
(1, 'M',   'Xám',  '#808080', 15), (1, 'L',   'Xám',  '#808080', 10),
-- Product 2: Áo sơ mi
(2, 'S',   'Trắng', '#FFFFFF', 15), (2, 'M',   'Trắng', '#FFFFFF', 20),
(2, 'L',   'Trắng', '#FFFFFF', 25), (2, 'XL',  'Trắng', '#FFFFFF', 10),
(2, 'M',   'Xanh', '#4169E1', 10),
-- Product 5: Quần jean nam
(5, '28',  'Xanh đậm', '#191970', 15), (5, '29', 'Xanh đậm', '#191970', 20),
(5, '30',  'Xanh đậm', '#191970', 25), (5, '31', 'Xanh đậm', '#191970', 15),
(5, '32',  'Xanh đậm', '#191970', 10),
(5, '30',  'Đen', '#000000', 15),     (5, '31', 'Đen', '#000000', 10);

-- Sample reviews
INSERT INTO reviews (product_id, user_id, rating, comment) VALUES
(1, 1, 5, 'Áo rất đẹp, đúng form như mô tả, vải mềm mại.'),
(1, 1, 4, 'Chất lượng tốt, giao hàng nhanh.'),
(5, 1, 5, 'Quần jean chuẩn, ôm dáng, rất hài lòng!');
