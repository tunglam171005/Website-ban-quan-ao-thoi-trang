import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, Search, LogOut, LayoutDashboard, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './Navbar.css';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen]   = useState(false);
  const [scrolled, setScrolled]   = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery]   = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    navigate('/');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setMenuOpen(false);
    }
  };

  const navLinks = [
    { to: '/',         label: 'Trang Chủ' },
    { to: '/shop',     label: 'Shop' },
    { to: '/shop?category=ao-nam',  label: 'Áo Nam' },
    { to: '/shop?category=ao-nu',   label: 'Áo Nữ' },
    { to: '/shop?category=quan-nam', label: 'Quần' },
  ];

  return (
    <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="navbar__inner">
        {/* Logo */}
        <Link to="/" className="navbar__logo">
          <span className="navbar__logo-icon">✦</span>
          TLAM <span>Fashion</span>
        </Link>

        {/* Desktop Nav Links */}
        <ul className="navbar__links">
          {navLinks.map(l => (
            <li key={l.to}>
              <NavLink to={l.to} className={({ isActive }) => isActive && l.to === '/' ? 'active' : ''}>
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Search */}
        <form className="navbar__search" onSubmit={handleSearch}>
          <input
            type="text" placeholder="Tìm kiếm sản phẩm..."
            value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
          />
          <button type="submit"><Search size={16} /></button>
        </form>

        {/* Right Icons */}
        <div className="navbar__actions">
          {/* Cart */}
          <Link to="/cart" className="navbar__icon-btn">
            <ShoppingBag size={22} />
            {cart.count > 0 && <span className="navbar__badge">{cart.count}</span>}
          </Link>

          {/* User Menu */}
          {isAuthenticated ? (
            <div className="navbar__user-menu">
              <button className="navbar__icon-btn" onClick={() => setUserMenuOpen(o => !o)}>
                <div className="navbar__avatar">{user?.full_name?.[0]?.toUpperCase() || 'U'}</div>
              </button>
              {userMenuOpen && (
                <div className="navbar__dropdown">
                  <div className="navbar__dropdown-header">
                    <p className="navbar__dropdown-name">{user?.full_name}</p>
                    <p className="navbar__dropdown-email">{user?.email}</p>
                  </div>
                  <div className="navbar__dropdown-divider" />
                  {isAdmin && (
                    <Link to="/admin" className="navbar__dropdown-item" onClick={() => setUserMenuOpen(false)}>
                      <LayoutDashboard size={15} /> Admin Dashboard
                    </Link>
                  )}
                  <Link to="/orders" className="navbar__dropdown-item" onClick={() => setUserMenuOpen(false)}>
                    <Package size={15} /> Đơn hàng của tôi
                  </Link>
                  <div className="navbar__dropdown-divider" />
                  <button className="navbar__dropdown-item navbar__dropdown-item--danger" onClick={handleLogout}>
                    <LogOut size={15} /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">Đăng nhập</Link>
          )}

          {/* Mobile Menu Toggle */}
          <button className="navbar__mobile-toggle" onClick={() => setMenuOpen(o => !o)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="navbar__mobile-menu">
          <form className="navbar__mobile-search" onSubmit={handleSearch}>
            <input type="text" placeholder="Tìm kiếm..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
            <button type="submit"><Search size={16} /></button>
          </form>
          {navLinks.map(l => (
            <Link key={l.to} to={l.to} className="navbar__mobile-link" onClick={() => setMenuOpen(false)}>
              {l.label}
            </Link>
          ))}
          {!isAuthenticated && (
            <Link to="/login" className="btn btn-primary btn-block" onClick={() => setMenuOpen(false)}>
              Đăng nhập
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
