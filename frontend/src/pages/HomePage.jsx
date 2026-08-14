import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Zap, Shield, Truck, RotateCcw } from 'lucide-react';
import { productAPI } from '../services/api';
import ProductCard from '../components/ProductCard';
import './HomePage.css';

const formatPrice = (p) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);

const categoryImages = {
  'ao-nam':    'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=600&q=80',
  'ao-nu':     'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80',
  'quan-nam':  'https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80',
  'quan-nu':   'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=600&q=80',
  'dam-vay':   'https://images.unsplash.com/photo-1572804013427-4d7ca7268217?w=600&q=80',
  'phu-kien':  'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&q=80',
};

const getCategoryImage = (cat) => {
  if (cat.image_url) return cat.image_url;
  return categoryImages[cat.slug] || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600&q=80';
};

export default function HomePage() {
  const [featured, setFeatured]     = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const [featRes, bestRes, catRes] = await Promise.all([
          productAPI.getAll({ featured: 'true', limit: 4 }),
          productAPI.getAll({ bestseller: 'true', limit: 8 }),
          productAPI.getCategories(),
        ]);
        setFeatured(featRes.data || []);
        setBestsellers(bestRes.data || []);
        setCategories(catRes.data || []);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  return (
    <div className="homepage">
      {/* ── HERO ── */}
      <section className="hero">
        <div className="hero__bg" />
        <div className="hero__content container">
          <div className="hero__text">
            <span className="hero__tag">✦ Bộ sưu tập mới 2024</span>
            <h1 className="hero__title">
              Phong Cách<br />
              <span className="hero__title-accent">Định Nghĩa</span><br />
              Con Người Bạn
            </h1>
            <p className="hero__desc">Khám phá thời trang cao cấp, thiết kế tinh tế cho từng khoảnh khắc trong cuộc sống của bạn.</p>
            <div className="hero__cta">
              <Link to="/shop" className="btn btn-primary btn-lg">
                Khám Phá Ngay <ArrowRight size={20} />
              </Link>
              <Link to="/shop?featured=true" className="btn btn-secondary btn-lg">Bộ Sưu Tập</Link>
            </div>
            <div className="hero__stats">
              <div><strong>10,000+</strong><span>Sản phẩm</span></div>
              <div className="hero__stats-dot" />
              <div><strong>50,000+</strong><span>Khách hàng</span></div>
              <div className="hero__stats-dot" />
              <div><strong>4.9★</strong><span>Đánh giá</span></div>
            </div>
          </div>
          <div className="hero__image-wrap">
            <div className="hero__image-glow" />
            <img src="https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600&q=80" alt="Fashion" className="hero__image" />
            <div className="hero__floating-card hero__floating-card--1">
              <Zap size={16} color="#f0a500" />
              <span>Flash Sale -30%</span>
            </div>
            <div className="hero__floating-card hero__floating-card--2">
              <Truck size={14} color="#22c55e" />
              <span>Miễn phí vận chuyển</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="features container">
        {[
          { icon: <Truck size={22} />, title: 'Miễn Phí Ship', desc: 'Đơn hàng từ 500K' },
          { icon: <RotateCcw size={22} />, title: 'Đổi Trả 30 Ngày', desc: 'Hoàn tiền 100%' },
          { icon: <Shield size={22} />, title: 'Bảo Mật Tuyệt Đối', desc: 'Thanh toán an toàn' },
          { icon: <Zap size={22} />, title: 'Giao Nhanh 2H', desc: 'Nội thành TP.HCM' },
        ].map((f, i) => (
          <div key={i} className="feature-item">
            <div className="feature-icon">{f.icon}</div>
            <div>
              <h4>{f.title}</h4>
              <p>{f.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* ── CATEGORIES ── */}
      <section className="section container">
        <div className="section-header">
          <h2 className="section-title">Danh Mục Sản Phẩm</h2>
          <p className="section-subtitle">Khám phá đa dạng phong cách thời trang</p>
        </div>
        <div className="cat-grid">
          {categories.map(cat => (
            <Link key={cat.id} to={`/shop?category=${cat.slug}`} className="cat-card">
              <div className="cat-card__bg" style={{ backgroundImage: `url(${getCategoryImage(cat)})` }} />
              <div className="cat-card__overlay" />
              <div className="cat-card__content">
                <h3>{cat.name}</h3>
                <span>{cat.product_count} sản phẩm</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── FEATURED ── */}
      {featured.length > 0 && (
        <section className="section container">
          <div className="section-header">
            <h2 className="section-title">Sản Phẩm Nổi Bật</h2>
            <Link to="/shop?featured=true" className="section-link">Xem tất cả <ArrowRight size={16} /></Link>
          </div>
          {loading ? <div className="spinner" /> : (
            <div className="product-grid">
              {featured.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </section>
      )}

      {/* ── BANNER ── */}
      <section className="promo-banner">
        <div className="container">
          <div className="promo-banner__inner">
            <div className="promo-banner__text">
              <span className="badge badge-accent">⚡ Flash Sale</span>
              <h2>Giảm Đến <span>50%</span> Cho Đơn Đầu Tiên</h2>
              <p>Nhập mã <strong>WELCOME10</strong> để nhận ngay ưu đãi</p>
              <Link to="/shop" className="btn btn-primary">Mua Sắm Ngay</Link>
            </div>
            <img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=500&q=80" alt="Sale" className="promo-banner__img" />
          </div>
        </div>
      </section>

      {/* ── BESTSELLERS ── */}
      {bestsellers.length > 0 && (
        <section className="section container">
          <div className="section-header">
            <h2 className="section-title">🔥 Bán Chạy Nhất</h2>
            <Link to="/shop?bestseller=true" className="section-link">Xem tất cả <ArrowRight size={16} /></Link>
          </div>
          {loading ? <div className="spinner" /> : (
            <div className="product-grid">
              {bestsellers.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
