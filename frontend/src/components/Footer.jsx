import { Link } from 'react-router-dom';
import { Instagram, Facebook, Youtube, Mail, Phone, MapPin } from 'lucide-react';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="container">
          <div className="footer__grid">
            <div className="footer__brand">
              <Link to="/" className="footer__logo">✦ TLAM <span>Fashion</span></Link>
              <p>Thương hiệu thời trang cao cấp, mang đến phong cách hiện đại và đẳng cấp cho mọi người.</p>
              <div className="footer__socials">
                <a href="#" aria-label="Facebook"><Facebook size={18} /></a>
                <a href="#" aria-label="Instagram"><Instagram size={18} /></a>
                <a href="#" aria-label="Youtube"><Youtube size={18} /></a>
              </div>
            </div>
            <div className="footer__col">
              <h4>Danh Mục</h4>
              <ul>
                <li><Link to="/shop?category=ao-nam">Áo Nam</Link></li>
                <li><Link to="/shop?category=ao-nu">Áo Nữ</Link></li>
                <li><Link to="/shop?category=quan-nam">Quần Nam</Link></li>
                <li><Link to="/shop?category=quan-nu">Quần Nữ</Link></li>
                <li><Link to="/shop?category=dam-vay">Đầm & Váy</Link></li>
              </ul>
            </div>
            <div className="footer__col">
              <h4>Hỗ Trợ</h4>
              <ul>
                <li><Link to="#">Chính sách đổi trả</Link></li>
                <li><Link to="#">Chính sách vận chuyển</Link></li>
                <li><Link to="#">Hướng dẫn chọn size</Link></li>
                <li><Link to="#">Câu hỏi thường gặp</Link></li>
                <li><Link to="/orders">Tra cứu đơn hàng</Link></li>
              </ul>
            </div>
            <div className="footer__col">
              <h4>Liên Hệ</h4>
              <div className="footer__contact">
                <div><Phone size={14} /><span>0909 123 456</span></div>
                <div><Mail size={14} /><span>hello@tlamfashion.vn</span></div>
                <div><MapPin size={14} /><span>123 Đường Thời Trang, Q.1, TP.HCM</span></div>
              </div>
              <div className="footer__newsletter">
                <p>Đăng ký nhận ưu đãi:</p>
                <form onSubmit={e => e.preventDefault()}>
                  <input type="email" placeholder="Email của bạn" />
                  <button type="submit">Đăng ký</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="footer__bottom">
        <div className="container">
          <p>© 2024 TLAM Fashion. All rights reserved.</p>
          <p>Thiết kế với ♥ bởi TLAM Fashion Team</p>
        </div>
      </div>
    </footer>
  );
}
