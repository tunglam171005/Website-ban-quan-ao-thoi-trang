import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor – attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor – handle 401
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error.response?.data || error);
  }
);

// ─── AUTH ───────────────────────────────────
export const authAPI = {
  login:          (data) => api.post('/auth/login', data),
  register:       (data) => api.post('/auth/register', data),
  getProfile:     ()     => api.get('/auth/profile'),
  updateProfile:  (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// ─── PRODUCTS ────────────────────────────────
export const productAPI = {
  getAll:        (params) => api.get('/products', { params }),
  getBySlug:     (slug)   => api.get(`/products/${slug}`),
  getCategories: ()       => api.get('/products/categories'),
  addReview:     (id, data) => api.post(`/products/${id}/reviews`, data),
};

// ─── CART ─────────────────────────────────────
export const cartAPI = {
  get:         ()          => api.get('/cart'),
  add:         (data)      => api.post('/cart', data),
  update:      (id, data)  => api.put(`/cart/${id}`, data),
  remove:      (id)        => api.delete(`/cart/${id}`),
  clear:       ()          => api.delete('/cart'),
  applyCoupon: (data)      => api.post('/cart/coupon/apply', data),
};

// ─── ORDERS ───────────────────────────────────
export const orderAPI = {
  create:   (data)    => api.post('/orders', data),
  getAll:   (params)  => api.get('/orders', { params }),
  getByCode:(code)    => api.get(`/orders/${code}`),
  cancel:   (code, data) => api.put(`/orders/${code}/cancel`, data),
};

// ─── ADMIN ────────────────────────────────────
export const adminAPI = {
  getDashboard:      ()         => api.get('/admin/dashboard'),
  // Products
  getProducts:       (params)   => api.get('/admin/products', { params }),
  createProduct:     (data)     => api.post('/admin/products', data),
  updateProduct:     (id, data) => api.put(`/admin/products/${id}`, data),
  deleteProduct:     (id)       => api.delete(`/admin/products/${id}`),
  // Orders
  getOrders:         (params)   => api.get('/admin/orders', { params }),
  getOrderDetail:    (id)       => api.get(`/admin/orders/${id}`),
  updateOrderStatus: (id, data) => api.put(`/admin/orders/${id}/status`, data),
  // Users
  getUsers:          (params)   => api.get('/admin/users', { params }),
  toggleUser:        (id)       => api.put(`/admin/users/${id}/toggle`),
};

export default api;
