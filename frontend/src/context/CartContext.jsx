import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartAPI } from '../services/api';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState({ items: [], total: 0, count: 0 });
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) { setCart({ items: [], total: 0, count: 0 }); return; }
    try {
      const res = await cartAPI.get();
      if (res.success) setCart(res.data);
    } catch {}
  }, [isAuthenticated]);

  useEffect(() => { fetchCart(); }, [fetchCart]);

  const addToCart = async (product_id, variant_id, quantity = 1) => {
    if (!isAuthenticated) { toast.error('Vui lòng đăng nhập để thêm vào giỏ hàng!'); return false; }
    try {
      setLoading(true);
      await cartAPI.add({ product_id, variant_id, quantity });
      await fetchCart();
      toast.success('Đã thêm vào giỏ hàng!');
      return true;
    } catch (err) {
      toast.error(err.message || 'Có lỗi xảy ra!');
      return false;
    } finally { setLoading(false); }
  };

  const updateItem = async (itemId, quantity) => {
    try {
      await cartAPI.update(itemId, { quantity });
      await fetchCart();
    } catch (err) { toast.error(err.message || 'Lỗi cập nhật giỏ hàng'); }
  };

  const removeItem = async (itemId) => {
    try {
      await cartAPI.remove(itemId);
      await fetchCart();
      toast.success('Đã xóa sản phẩm khỏi giỏ!');
    } catch (err) { toast.error(err.message || 'Lỗi xóa sản phẩm'); }
  };

  const clearCart = async () => {
    try {
      await cartAPI.clear();
      setCart({ items: [], total: 0, count: 0 });
    } catch {}
  };

  return (
    <CartContext.Provider value={{ cart, loading, addToCart, updateItem, removeItem, clearCart, fetchCart }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
