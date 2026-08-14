import { Link } from 'react-router-dom';
import { ShoppingCart, Star, Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import './ProductCard.css';

const formatPrice = (p) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { id, name, slug, price, sale_price, main_image, is_bestseller, avg_rating, review_count, category_name } = product;
  const discountPct = sale_price ? Math.round((1 - sale_price / price) * 100) : null;

  return (
    <div className="pcard">
      <div className="pcard__image-wrap">
        <Link to={`/product/${slug}`}>
          <img src={main_image || 'https://via.placeholder.com/400x500?text=No+Image'} alt={name} className="pcard__image" loading="lazy" />
        </Link>
        {discountPct && <span className="pcard__discount-badge">-{discountPct}%</span>}
        {is_bestseller && <span className="pcard__best-badge">🔥 Bán chạy</span>}
        <button className="pcard__wishlist"><Heart size={16} /></button>
        <div className="pcard__hover-actions">
          <button className="pcard__cart-btn" onClick={() => addToCart(id, null, 1)}>
            <ShoppingCart size={16} /> Thêm vào giỏ
          </button>
        </div>
      </div>

      <div className="pcard__body">
        {category_name && <span className="pcard__category">{category_name}</span>}
        <Link to={`/product/${slug}`} className="pcard__name">{name}</Link>
        <div className="pcard__footer">
          <div className="pcard__prices">
            {sale_price ? (
              <>
                <span className="pcard__price-sale">{formatPrice(sale_price)}</span>
                <span className="pcard__price-old">{formatPrice(price)}</span>
              </>
            ) : (
              <span className="pcard__price">{formatPrice(price)}</span>
            )}
          </div>
          {avg_rating > 0 && (
            <div className="pcard__rating">
              <Star size={12} fill="#f0a500" color="#f0a500" />
              <span>{parseFloat(avg_rating).toFixed(1)}</span>
              {review_count > 0 && <span className="pcard__rating-count">({review_count})</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
