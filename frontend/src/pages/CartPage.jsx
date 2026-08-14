import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Tag } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { cartAPI } from '../services/api';
import toast from 'react-hot-toast';
import './CartPage.css';

const fmt = (p) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);

export default function CartPage() {
  const { cart, updateItem, removeItem, clearCart } = useCart();
  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const navigate = useNavigate();

  const shipping = cart.total > 0 ? 30000 : 0;
  const total = cart.total - discount + shipping;

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    setCouponLoading(true);
    try {
      const res = await cartAPI.applyCoupon({ code: coupon.toUpperCase(), subtotal: cart.total });
      setDiscount(res.discount);
      setCouponApplied(coupon.toUpperCase());
      toast.success(`Áp dụng mã giảm giá thành công! Giảm ${fmt(res.discount)}`);
    } catch (err) {
      toast.error(err.message || 'Mã không hợp lệ!');
    } finally { setCouponLoading(false); }
  };

  const removeCoupon = () => { setDiscount(0); setCouponApplied(''); setCoupon(''); };

  if (cart.items.length === 0) {
    return (
      <div className="page-wrapper">
        <div className="container">
          <div className="empty-state" style={{ paddingTop: '80px' }}>
            <ShoppingBag size={64} style={{ margin: '0 auto 20px', opacity: .3 }} />
            <h2>Giỏ hàng của bạn đang trống</h2>
            <p style={{ marginTop: '8px', color: 'var(--color-text-muted)' }}>Hãy khám phá và thêm sản phẩm yêu thích!</p>
            <Link to="/shop" className="btn btn-primary" style={{ marginTop: '24px' }}>Mua sắm ngay</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page page-wrapper">
      <div className="container">
        <h1 className="cart-page__title">Giỏ Hàng <span>({cart.count} sản phẩm)</span></h1>

        <div className="cart-layout">
          {/* Items */}
          <div className="cart-items">
            {cart.items.map(item => {
              const itemPrice = item.sale_price || item.price;
              return (
                <div key={item.id} className="cart-item">
                  <img src={item.main_image || 'https://via.placeholder.com/100x120'} alt={item.name} className="cart-item__img" />
                  <div className="cart-item__info">
                    <Link to={`/product/${item.slug}`} className="cart-item__name">{item.name}</Link>
                    <div className="cart-item__meta">
                      {item.size && <span className="badge badge-muted">Size: {item.size}</span>}
                      {item.color && <span className="badge badge-muted">{item.color}</span>}
                    </div>
                    <div className="cart-item__price">{fmt(itemPrice)}</div>
                  </div>
                  <div className="cart-item__controls">
                    <div className="qty-control">
                      <button onClick={() => item.quantity > 1 ? updateItem(item.id, item.quantity - 1) : removeItem(item.id)}>
                        <Minus size={14} />
                      </button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateItem(item.id, item.quantity + 1)}>
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="cart-item__subtotal">{fmt(itemPrice * item.quantity)}</div>
                    <button className="cart-item__remove" onClick={() => removeItem(item.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <div className="cart-summary">
            <div className="cart-summary__card">
              <h3>Tóm Tắt Đơn Hàng</h3>
              <div className="divider" />

              {/* Coupon */}
              <div className="coupon-section">
                <label className="form-label"><Tag size={14} /> Mã giảm giá</label>
                {couponApplied ? (
                  <div className="coupon-applied">
                    <span className="badge badge-success">✓ {couponApplied}</span>
                    <button onClick={removeCoupon} className="btn btn-ghost btn-sm">Xóa</button>
                  </div>
                ) : (
                  <div className="coupon-input">
                    <input type="text" className="form-input" placeholder="Nhập mã giảm giá..." value={coupon} onChange={e => setCoupon(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && applyCoupon()} />
                    <button className="btn btn-secondary btn-sm" onClick={applyCoupon} disabled={couponLoading}>
                      {couponLoading ? '...' : 'Áp dụng'}
                    </button>
                  </div>
                )}
              </div>
              <div className="divider" />

              {/* Price Breakdown */}
              <div className="cart-summary__rows">
                <div className="cart-summary__row">
                  <span>Tạm tính</span><span>{fmt(cart.total)}</span>
                </div>
                {discount > 0 && (
                  <div className="cart-summary__row cart-summary__row--discount">
                    <span>Giảm giá ({couponApplied})</span><span>-{fmt(discount)}</span>
                  </div>
                )}
                <div className="cart-summary__row">
                  <span>Phí vận chuyển</span>
                  <span>{cart.total >= 500000 ? <span style={{color:'var(--color-success)'}}>Miễn phí</span> : fmt(shipping)}</span>
                </div>
                <div className="divider" />
                <div className="cart-summary__row cart-summary__row--total">
                  <span>Tổng cộng</span>
                  <span>{fmt(cart.total >= 500000 ? cart.total - discount : total)}</span>
                </div>
              </div>

              <button className="btn btn-primary btn-block btn-lg" style={{marginTop:'20px'}}
                onClick={() => navigate('/checkout', { state: { discount, couponApplied } })}>
                Thanh Toán <ArrowRight size={18} />
              </button>
              <Link to="/shop" className="btn btn-secondary btn-block" style={{marginTop:'10px'}}>
                Tiếp Tục Mua Sắm
              </Link>

              {cart.total < 500000 && (
                <p className="cart-summary__freeship-hint">
                  Mua thêm <strong>{fmt(500000 - cart.total)}</strong> để được miễn phí vận chuyển!
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
