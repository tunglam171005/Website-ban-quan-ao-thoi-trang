import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle, CreditCard, Truck, MapPin, Phone, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { orderAPI } from '../services/api';
import toast from 'react-hot-toast';
import './CheckoutPage.css';

const fmt = (p) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);

export default function CheckoutPage() {
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { discount = 0, couponApplied = '' } = location.state || {};

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone:     user?.phone || '',
    address:   user?.address || '',
    city:      '',
    note:      '',
    payment_method: 'cod',
  });
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1=info, 2=payment, 3=success
  const [orderCode, setOrderCode] = useState('');

  const shipping = cart.total >= 500000 ? 0 : 30000;
  const total = cart.total - discount + shipping;

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.full_name || !form.phone || !form.address) {
      toast.error('Vui lòng điền đầy đủ thông tin giao hàng!'); return;
    }
    setLoading(true);
    try {
      const orderItems = cart.items.map(i => ({
        product_id: i.product_id, variant_id: i.variant_id, quantity: i.quantity
      }));
      const res = await orderAPI.create({
        ...form, coupon_code: couponApplied || undefined, items: orderItems
      });
      setOrderCode(res.data.order_code);
      setStep(3);
      await clearCart();
    } catch (err) {
      toast.error(err.message || 'Đặt hàng thất bại!');
    } finally { setLoading(false); }
  };

  if (step === 3) {
    return (
      <div className="checkout-page page-wrapper">
        <div className="container">
          <div className="checkout-success">
            <div className="checkout-success__icon"><CheckCircle size={64} color="#22c55e" /></div>
            <h1>Đặt Hàng Thành Công!</h1>
            <p>Cảm ơn bạn đã mua sắm tại TLAM Fashion.</p>
            <div className="checkout-success__code">
              Mã đơn hàng: <strong>{orderCode}</strong>
            </div>
            <p style={{color:'var(--color-text-muted)',fontSize:'.9rem'}}>Chúng tôi sẽ liên hệ xác nhận trong vòng 30 phút.</p>
            <div style={{display:'flex',gap:'12px',justifyContent:'center',marginTop:'24px'}}>
              <button className="btn btn-primary" onClick={() => navigate('/orders')}>Xem đơn hàng</button>
              <button className="btn btn-secondary" onClick={() => navigate('/')}>Tiếp tục mua sắm</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page page-wrapper">
      <div className="container">
        <h1 className="checkout-page__title">Thanh Toán</h1>
        <div className="checkout-layout">
          {/* Left: Form */}
          <div className="checkout-form">
            {/* Delivery Info */}
            <div className="checkout-section">
              <h2><MapPin size={18} /> Thông Tin Giao Hàng</h2>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label"><User size={13} /> Họ và tên *</label>
                  <input className="form-input" placeholder="Nguyễn Văn A" value={form.full_name} onChange={set('full_name')} />
                </div>
                <div className="form-group">
                  <label className="form-label"><Phone size={13} /> Số điện thoại *</label>
                  <input className="form-input" placeholder="0909 123 456" value={form.phone} onChange={set('phone')} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Địa chỉ *</label>
                <input className="form-input" placeholder="Số nhà, tên đường, phường/xã" value={form.address} onChange={set('address')} />
              </div>
              <div className="form-group">
                <label className="form-label">Tỉnh / Thành phố</label>
                <select className="form-input" value={form.city} onChange={set('city')}>
                  <option value="">-- Chọn tỉnh thành --</option>
                  {['TP. Hồ Chí Minh','Hà Nội','Đà Nẵng','Cần Thơ','Hải Phòng','Bình Dương','Đồng Nai'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Ghi chú</label>
                <textarea className="form-input" rows={3} placeholder="Ghi chú về đơn hàng..." value={form.note} onChange={set('note')} />
              </div>
            </div>

            {/* Payment Method */}
            <div className="checkout-section">
              <h2><CreditCard size={18} /> Phương Thức Thanh Toán</h2>
              <div className="payment-methods">
                <label className={`payment-method ${form.payment_method === 'cod' ? 'active' : ''}`}>
                  <input type="radio" name="payment" value="cod" checked={form.payment_method === 'cod'} onChange={set('payment_method')} />
                  <Truck size={22} />
                  <div>
                    <strong>Thanh toán khi nhận hàng (COD)</strong>
                    <span>Trả tiền mặt khi nhận hàng</span>
                  </div>
                </label>
                <label className={`payment-method ${form.payment_method === 'banking' ? 'active' : ''}`}>
                  <input type="radio" name="payment" value="banking" checked={form.payment_method === 'banking'} onChange={set('payment_method')} />
                  <CreditCard size={22} />
                  <div>
                    <strong>Chuyển khoản ngân hàng</strong>
                    <span>Thanh toán qua QR Code / Internet Banking</span>
                  </div>
                </label>
              </div>

              {form.payment_method === 'banking' && (
                <div className="banking-info">
                  <h4>Thông tin chuyển khoản:</h4>
                  <p><strong>Ngân hàng:</strong> Vietcombank</p>
                  <p><strong>Số tài khoản:</strong> 1234 5678 9012</p>
                  <p><strong>Chủ TK:</strong> TLAM FASHION VN</p>
                  <p><strong>Nội dung:</strong> Đặt hàng TLAM Fashion</p>
                  <div className="banking-qr">
                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=TLAMFASHION-PAYMENT`} alt="QR" />
                    <span>Quét mã QR để thanh toán</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="checkout-summary">
            <div className="checkout-summary__card">
              <h3>Đơn Hàng ({cart.count} sản phẩm)</h3>
              <div className="divider" />
              <div className="checkout-items">
                {cart.items.map(item => {
                  const price = item.sale_price || item.price;
                  return (
                    <div key={item.id} className="checkout-item">
                      <div className="checkout-item__img-wrap">
                        <img src={item.main_image} alt={item.name} />
                        <span className="checkout-item__qty">{item.quantity}</span>
                      </div>
                      <div className="checkout-item__info">
                        <p>{item.name}</p>
                        {item.size && <small>Size: {item.size}{item.color && ` | ${item.color}`}</small>}
                      </div>
                      <span className="checkout-item__price">{fmt(price * item.quantity)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="divider" />
              <div className="checkout-summary__rows">
                <div className="checkout-summary__row"><span>Tạm tính</span><span>{fmt(cart.total)}</span></div>
                {discount > 0 && <div className="checkout-summary__row" style={{color:'var(--color-success)'}}><span>Giảm giá</span><span>-{fmt(discount)}</span></div>}
                <div className="checkout-summary__row"><span>Vận chuyển</span><span>{shipping === 0 ? <span style={{color:'var(--color-success)'}}>Miễn phí</span> : fmt(shipping)}</span></div>
                <div className="divider" />
                <div className="checkout-summary__row checkout-summary__row--total"><span>Tổng cộng</span><span>{fmt(total)}</span></div>
              </div>
              <button className="btn btn-primary btn-block btn-lg" style={{marginTop:'20px'}} onClick={handleSubmit} disabled={loading || cart.items.length === 0}>
                {loading ? 'Đang xử lý...' : 'Xác Nhận Đặt Hàng'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
