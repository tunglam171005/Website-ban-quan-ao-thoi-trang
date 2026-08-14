import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, ShieldCheck, Truck, RotateCcw, Minus, Plus, ShoppingCart, Heart } from 'lucide-react';
import { productAPI } from '../services/api';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import toast from 'react-hot-toast';
import './ProductDetailPage.css';

const fmt = (p) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [activeImage, setActiveImage] = useState('');
  const [qty, setQty] = useState(1);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const res = await productAPI.getBySlug(slug);
        setProduct(res.data);
        setActiveImage(res.data.main_image);
        if (res.data.variants?.length > 0) {
          setSelectedSize(res.data.variants[0].size);
          setSelectedColor(res.data.variants[0].color);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
    window.scrollTo(0,0);
  }, [slug]);

  if (loading) return <div className="page-wrapper"><div className="loading-overlay"><div className="spinner" /></div></div>;
  if (!product) return <div className="page-wrapper"><div className="empty-state"><h2>Không tìm thấy sản phẩm</h2></div></div>;

  const { name, price, sale_price, description, category_name, avg_rating, review_count, images, variants, reviews, related } = product;
  const currentPrice = sale_price || price;
  const discountPct = sale_price ? Math.round((1 - sale_price / price) * 100) : null;

  // Extract unique sizes and colors
  const sizes = [...new Set(variants.map(v => v.size).filter(Boolean))];
  const colors = [...new Set(variants.map(v => v.color).filter(Boolean))];

  // Find exact variant
  const currentVariant = variants.find(v => v.size === selectedSize && v.color === selectedColor);
  const maxStock = currentVariant ? currentVariant.stock : (product.stock_quantity || 0);

  const handleAddToCart = async () => {
    if (sizes.length > 0 && !selectedSize) return toast.error('Vui lòng chọn Size');
    if (colors.length > 0 && !selectedColor) return toast.error('Vui lòng chọn Màu sắc');
    
    const variantId = currentVariant?.id || null;
    await addToCart(product.id, variantId, qty);
  };

  const allImages = [product.main_image, ...(Array.isArray(images) ? images : [])].filter(Boolean);

  return (
    <div className="pdp page-wrapper">
      <div className="container">
        {/* Breadcrumb */}
        <div className="pdp__breadcrumb">
          <Link to="/">Trang chủ</Link> / <Link to={`/shop?category=${product.category_slug}`}>{category_name}</Link> / <span>{name}</span>
        </div>

        <div className="pdp__top">
          {/* Gallery */}
          <div className="pdp__gallery">
            <div className="pdp__gallery-main">
              <img src={activeImage} alt={name} />
              {discountPct && <span className="pdp__badge-discount">-{discountPct}%</span>}
            </div>
            {allImages.length > 1 && (
              <div className="pdp__gallery-thumbs">
                {allImages.map((img, i) => (
                  <button key={i} className={`pdp__thumb ${activeImage === img ? 'active' : ''}`} onClick={() => setActiveImage(img)}>
                    <img src={img} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="pdp__info">
            <h1 className="pdp__title">{name}</h1>
            <div className="pdp__meta">
              {avg_rating > 0 && (
                <div className="pdp__rating">
                  <Star size={16} fill="#f0a500" color="#f0a500" />
                  <span>{parseFloat(avg_rating).toFixed(1)}</span>
                  <span className="pdp__review-count">({review_count} đánh giá)</span>
                </div>
              )}
              <span className="pdp__sold">Đã bán {product.sold_count}</span>
            </div>

            <div className="pdp__prices">
              <span className="pdp__price">{fmt(currentPrice)}</span>
              {sale_price && <span className="pdp__price-old">{fmt(price)}</span>}
            </div>

            <p className="pdp__desc">{description}</p>
            <div className="divider" />

            {/* Variants */}
            {sizes.length > 0 && (
              <div className="pdp__variant">
                <h4>Kích thước: <span>{selectedSize}</span></h4>
                <div className="pdp__options">
                  {sizes.map(s => (
                    <button key={s} className={`pdp__option-btn ${selectedSize === s ? 'active' : ''}`} onClick={() => setSelectedSize(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}

            {colors.length > 0 && (
              <div className="pdp__variant">
                <h4>Màu sắc: <span>{selectedColor}</span></h4>
                <div className="pdp__options">
                  {colors.map(c => {
                    const v = variants.find(vr => vr.color === c);
                    return (
                      <button key={c} className={`pdp__option-btn ${selectedColor === c ? 'active' : ''}`} onClick={() => setSelectedColor(c)}>
                        {v?.color_code && <span className="color-dot" style={{backgroundColor: v.color_code}} />}
                        {c}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="pdp__actions">
              <div className="pdp__qty">
                <button onClick={() => setQty(q => Math.max(1, q - 1))}><Minus size={16} /></button>
                <span>{qty}</span>
                <button onClick={() => setQty(q => Math.min(maxStock, q + 1))}><Plus size={16} /></button>
              </div>
              <button className="btn btn-primary btn-lg pdp__add-btn" onClick={handleAddToCart} disabled={maxStock === 0}>
                <ShoppingCart size={18} /> {maxStock === 0 ? 'Hết Hàng' : 'Thêm Vào Giỏ'}
              </button>
              <button className="btn btn-secondary btn-lg pdp__wish-btn"><Heart size={20} /></button>
            </div>
            <p className="pdp__stock-hint">Kho còn: <strong>{maxStock}</strong> sản phẩm</p>

            <div className="pdp__features">
              <div><Truck size={18} /> <span>Giao hàng toàn quốc</span></div>
              <div><ShieldCheck size={18} /> <span>Cam kết chính hãng</span></div>
              <div><RotateCcw size={18} /> <span>Đổi trả 7 ngày</span></div>
            </div>
          </div>
        </div>

        {/* Reviews */}
        <div className="pdp__tabs">
          <div className="pdp__tab-header">
            <h3>Đánh giá sản phẩm ({review_count})</h3>
          </div>
          <div className="pdp__tab-content pdp__reviews">
            {reviews?.length > 0 ? reviews.map(r => (
              <div key={r.id} className="review-item">
                <div className="review-item__avatar">{r.full_name?.charAt(0)}</div>
                <div className="review-item__content">
                  <h5>{r.full_name}</h5>
                  <div className="stars">
                    {[1,2,3,4,5].map(s => <Star key={s} size={12} fill={s <= r.rating ? '#f0a500' : 'none'} color={s <= r.rating ? '#f0a500' : '#444'} />)}
                  </div>
                  <p>{r.comment}</p>
                  <span>{new Date(r.created_at).toLocaleDateString('vi-VN')}</span>
                </div>
              </div>
            )) : <p className="text-muted">Chưa có đánh giá nào.</p>}
          </div>
        </div>

        {/* Related */}
        {related?.length > 0 && (
          <div className="pdp__related">
            <h2 className="section-title" style={{fontSize: '1.8rem', marginBottom: '24px'}}>Sản Phẩm Tương Tự</h2>
            <div className="product-grid">
              {related.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
