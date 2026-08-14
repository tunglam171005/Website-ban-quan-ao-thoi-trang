import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight, X } from 'lucide-react';
import { orderAPI } from '../services/api';
import toast from 'react-hot-toast';
import './OrdersPage.css';

const fmt = (p) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
const STATUS_LABELS = { pending:'Chờ xác nhận', confirmed:'Đã xác nhận', shipping:'Đang giao', delivered:'Đã giao', cancelled:'Đã hủy' };
const STATUS_MAP = { pending:'badge-accent', confirmed:'badge-info', shipping:'badge-muted', delivered:'badge-success', cancelled:'badge-danger' };

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState('');
  const [selected, setSelected] = useState(null);

  const fetchOrders = async (status='') => {
    setLoading(true);
    try {
      const res = await orderAPI.getAll({ status: status || undefined, limit: 20 });
      setOrders(res.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOrders(activeStatus); }, [activeStatus]);

  const handleCancel = async (code) => {
    if (!window.confirm('Bạn có chắc muốn hủy đơn hàng này?')) return;
    try {
      await orderAPI.cancel(code, { reason: 'Khách hàng hủy' });
      toast.success('Đã hủy đơn hàng!');
      fetchOrders(activeStatus);
      setSelected(null);
    } catch (err) { toast.error(err.message || 'Lỗi hủy đơn!'); }
  };

  const tabs = [
    { value:'', label:'Tất cả' },
    { value:'pending', label:'Chờ xác nhận' },
    { value:'confirmed', label:'Đã xác nhận' },
    { value:'shipping', label:'Đang giao' },
    { value:'delivered', label:'Đã giao' },
    { value:'cancelled', label:'Đã hủy' },
  ];

  return (
    <div className="orders-page page-wrapper">
      <div className="container">
        <h1 className="orders-page__title">Đơn Hàng Của Tôi</h1>

        <div className="orders-tabs">
          {tabs.map(t => (
            <button key={t.value} className={`orders-tab ${activeStatus===t.value ? 'active':''}`}
              onClick={() => setActiveStatus(t.value)}>{t.label}</button>
          ))}
        </div>

        {loading ? <div className="spinner" /> : orders.length === 0 ? (
          <div className="empty-state">
            <Package size={64} />
            <h3>Chưa có đơn hàng nào</h3>
            <Link to="/shop" className="btn btn-primary" style={{marginTop:'16px'}}>Mua sắm ngay</Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map(order => (
              <div key={order.id} className="order-card" onClick={() => setSelected(order)}>
                <div className="order-card__header">
                  <div>
                    <span className="order-card__code">#{order.order_code}</span>
                    <span className={`badge ${STATUS_MAP[order.order_status]}`}>{STATUS_LABELS[order.order_status]}</span>
                  </div>
                  <span className="order-card__date">{new Date(order.created_at).toLocaleDateString('vi-VN')}</span>
                </div>
                <div className="order-card__body">
                  <div className="order-card__info">
                    <span>{order.item_count} sản phẩm</span>
                    <span className="order-card__payment">{order.payment_method === 'cod' ? 'COD' : 'Chuyển khoản'}</span>
                  </div>
                  <div className="order-card__total">{fmt(order.total_amount)}</div>
                </div>
                <div className="order-card__footer">
                  <span className="order-card__view">Xem chi tiết <ChevronRight size={14} /></span>
                  {['pending','confirmed'].includes(order.order_status) && (
                    <button className="btn btn-danger btn-sm" onClick={e => { e.stopPropagation(); handleCancel(order.order_code); }}>
                      <X size={14} /> Hủy đơn
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Detail Modal */}
        {selected && (
          <div className="order-modal-overlay" onClick={() => setSelected(null)}>
            <div className="order-modal" onClick={e => e.stopPropagation()}>
              <div className="order-modal__header">
                <h2>Đơn hàng #{selected.order_code}</h2>
                <button onClick={() => setSelected(null)}><X size={20} /></button>
              </div>
              <div className="order-modal__body">
                <div className="order-modal__info">
                  <p><strong>Trạng thái:</strong> <span className={`badge ${STATUS_MAP[selected.order_status]}`}>{STATUS_LABELS[selected.order_status]}</span></p>
                  <p><strong>Ngày đặt:</strong> {new Date(selected.created_at).toLocaleString('vi-VN')}</p>
                  <p><strong>Tổng tiền:</strong> <span style={{color:'var(--color-accent)',fontWeight:700}}>{fmt(selected.total_amount)}</span></p>
                  <p><strong>Thanh toán:</strong> {selected.payment_method === 'cod' ? 'COD - Tiền mặt khi nhận hàng' : 'Chuyển khoản ngân hàng'}</p>
                </div>
                {['pending','confirmed'].includes(selected.order_status) && (
                  <button className="btn btn-danger btn-sm" onClick={() => handleCancel(selected.order_code)}>
                    <X size={14} /> Hủy đơn hàng
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
