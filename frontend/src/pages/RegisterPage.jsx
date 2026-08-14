import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './AuthPage.css';

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', confirm: '' });
  const [showPwd, setShowPwd] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { toast.error('Mật khẩu xác nhận không khớp!'); return; }
    if (form.password.length < 6) { toast.error('Mật khẩu ít nhất 6 ký tự!'); return; }
    try {
      await register({ full_name: form.full_name, email: form.email, phone: form.phone, password: form.password });
      toast.success('Đăng ký thành công!');
      navigate('/');
    } catch (err) {
      toast.error(err.message || 'Đăng ký thất bại!');
    }
  };

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  return (
    <div className="auth-page page-wrapper">
      <div className="auth-card">
        <div className="auth-card__header">
          <Link to="/" className="auth-logo">✦ TLAM Fashion</Link>
          <h1>Tạo Tài Khoản</h1>
          <p>Tham gia cộng đồng thời trang của chúng tôi.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label">Họ và tên</label>
            <input type="text" className="form-input" placeholder="Nguyễn Văn A" value={form.full_name} onChange={set('full_name')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" placeholder="email@example.com" value={form.email} onChange={set('email')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Số điện thoại</label>
            <input type="tel" className="form-input" placeholder="0909 123 456" value={form.phone} onChange={set('phone')} />
          </div>
          <div className="form-group">
            <label className="form-label">Mật khẩu</label>
            <div className="input-icon-wrap">
              <input type={showPwd ? 'text' : 'password'} className="form-input" placeholder="Ít nhất 6 ký tự" value={form.password} onChange={set('password')} required />
              <button type="button" className="input-icon-btn" onClick={() => setShowPwd(v => !v)}>
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Xác nhận mật khẩu</label>
            <input type="password" className="form-input" placeholder="Nhập lại mật khẩu" value={form.confirm} onChange={set('confirm')} required />
          </div>

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? 'Đang tạo tài khoản...' : <><UserPlus size={18} /> Đăng Ký</>}
          </button>
        </form>

        <div className="auth-footer">
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </div>
      </div>
    </div>
  );
}
