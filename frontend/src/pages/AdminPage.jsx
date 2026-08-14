import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingBag, Users, LogOut, Search } from 'lucide-react';
import { adminAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './AdminPage.css';

const fmt = (p) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);

export default function AdminPage() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  
  // Data lists
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'dashboard') {
        const res = await adminAPI.getDashboard();
        setStats(res.data);
      } else if (activeTab === 'products') {
        const res = await adminAPI.getProducts();
        setProducts(res.data || []);
      } else if (activeTab === 'orders') {
        const res = await adminAPI.getOrders();
        setOrders(res.data || []);
      } else if (activeTab === 'users') {
        const res = await adminAPI.getUsers();
        setUsers(res.data || []);
      }
    } catch (err) {
      toast.error('Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleUpdateOrderStatus = async (id, status) => {
    try {
      await adminAPI.updateOrderStatus(id, { status });
      toast.success('Cập nhật trạng thái thành công');
      fetchData();
    } catch (err) { toast.error('Cập nhật thất bại'); }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const TABS = [
    { id: 'dashboard', label: 'Tổng Quan', icon: <LayoutDashboard size={18}/> },
    { id: 'orders', label: 'Đơn Hàng', icon: <Package size={18}/> },
    { id: 'products', label: 'Sản Phẩm', icon: <ShoppingBag size={18}/> },
    { id: 'users', label: 'Khách Hàng', icon: <Users size={18}/> },
  ];

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar__logo">
          <Link to="/">✦ TLAM Fashion</Link>
          <span>Admin Panel</span>
        </div>
        <nav className="admin-nav">
          {TABS.map(t => (
            <button key={t.id} className={`admin-nav__item ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}>
              {t.icon} {t.label}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar__footer">
          <div className="admin-user-info">
            <div className="avatar">A</div>
            <div>
              <strong>{user?.full_name}</strong>
              <span>Quản trị viên</span>
            </div>
          </div>
          <button className="btn btn-ghost btn-block" onClick={handleLogout} style={{justifyContent: 'flex-start', marginTop: '10px'}}>
            <LogOut size={16}/> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        <header className="admin-header">
          <h2>{TABS.find(t => t.id === activeTab)?.label}</h2>
          <div className="admin-header__actions">
            <Link to="/" className="btn btn-secondary btn-sm">Xem Website</Link>
          </div>
        </header>

        <div className="admin-content">
          {loading ? <div className="spinner"/> : (
            <>
              {activeTab === 'dashboard' && stats && (
                <div className="admin-dashboard">
                  <div className="stat-cards">
                    <div className="stat-card">
                      <span>Tổng Doanh Thu</span>
                      <h3>{fmt(stats.stats.revenue)}</h3>
                    </div>
                    <div className="stat-card">
                      <span>Tổng Đơn Hàng</span>
                      <h3>{stats.stats.orders}</h3>
                    </div>
                    <div className="stat-card">
                      <span>Đơn Chờ Duyệt</span>
                      <h3 style={{color: 'var(--color-warning)'}}>{stats.stats.pending_orders}</h3>
                    </div>
                    <div className="stat-card">
                      <span>Khách Hàng</span>
                      <h3>{stats.stats.users}</h3>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'orders' && (
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Mã ĐH</th>
                        <th>Khách hàng</th>
                        <th>Tổng tiền</th>
                        <th>Ngày đặt</th>
                        <th>Trạng thái</th>
                        <th>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(o => (
                        <tr key={o.id}>
                          <td><strong>#{o.order_code}</strong></td>
                          <td>{o.full_name}<br/><span className="text-muted">{o.phone}</span></td>
                          <td style={{color:'var(--color-accent)', fontWeight:600}}>{fmt(o.total_amount)}</td>
                          <td>{new Date(o.created_at).toLocaleDateString('vi-VN')}</td>
                          <td>
                            <select className="form-input" style={{padding:'4px 8px', fontSize:'.8rem', width:'130px'}}
                              value={o.order_status} onChange={e => handleUpdateOrderStatus(o.id, e.target.value)}>
                              <option value="pending">Chờ xác nhận</option>
                              <option value="confirmed">Đã xác nhận</option>
                              <option value="shipping">Đang giao</option>
                              <option value="delivered">Đã giao</option>
                              <option value="cancelled">Đã hủy</option>
                            </select>
                          </td>
                          <td>
                            <button className="btn btn-secondary btn-sm">Chi tiết</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'products' && (
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Sản phẩm</th>
                        <th>Danh mục</th>
                        <th>Giá bán</th>
                        <th>Tồn kho</th>
                        <th>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(p => (
                        <tr key={p.id}>
                          <td>
                            <div style={{display:'flex', gap:'10px', alignItems:'center'}}>
                              <img src={p.main_image} alt={p.name} style={{width:'40px', height:'40px', objectFit:'cover', borderRadius:'4px'}} />
                              <span style={{maxWidth:'200px', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{p.name}</span>
                            </div>
                          </td>
                          <td>{p.category_name}</td>
                          <td>{fmt(p.sale_price || p.price)}</td>
                          <td>{p.stock_quantity}</td>
                          <td>{p.is_active ? <span className="badge badge-success">Đang bán</span> : <span className="badge badge-danger">Đã ẩn</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'users' && (
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Họ tên</th>
                        <th>Email / SĐT</th>
                        <th>Số đơn</th>
                        <th>Đã chi tiêu</th>
                        <th>Ngày tham gia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(u => (
                        <tr key={u.id}>
                          <td><strong>{u.full_name}</strong></td>
                          <td>{u.email}<br/><span className="text-muted">{u.phone}</span></td>
                          <td>{u.order_count}</td>
                          <td>{fmt(u.total_spent)}</td>
                          <td>{new Date(u.created_at).toLocaleDateString('vi-VN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
