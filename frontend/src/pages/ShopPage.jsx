import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productAPI } from '../services/api';
import ProductCard from '../components/ProductCard';
import { Search, RefreshCw, SlidersHorizontal } from 'lucide-react';
import './ShopPage.css';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, total_pages: 1 });
  
  // Local state for filter inputs to avoid fetching on every keystroke
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [minPriceInput, setMinPriceInput] = useState(searchParams.get('min_price') || '');
  const [maxPriceInput, setMaxPriceInput] = useState(searchParams.get('max_price') || '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync inputs with URL when URL changes (e.g. from nav clicks)
  useEffect(() => {
    setSearchInput(searchParams.get('search') || '');
    setMinPriceInput(searchParams.get('min_price') || '');
    setMaxPriceInput(searchParams.get('max_price') || '');
  }, [searchParams]);

  // Load categories once
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await productAPI.getCategories();
        setCategories(res.data || []);
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    };
    fetchCats();
  }, []);

  // Load products when search parameters change
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = {
          page: searchParams.get('page') || 1,
          limit: 12,
          category: searchParams.get('category') || '',
          search: searchParams.get('search') || '',
          min_price: searchParams.get('min_price') || '',
          max_price: searchParams.get('max_price') || '',
          sort: searchParams.get('sort') || 'newest',
          featured: searchParams.get('featured') || '',
          bestseller: searchParams.get('bestseller') || '',
        };
        const res = await productAPI.getAll(params);
        setProducts(res.data || []);
        if (res.pagination) {
          setPagination(res.pagination);
        }
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [searchParams]);

  const updateParam = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set('page', '1'); // Reset to page 1 on filter change
    setSearchParams(newParams);
  };

  const handleApplyFilters = (e) => {
    if (e) e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    
    if (searchInput.trim()) newParams.set('search', searchInput);
    else newParams.delete('search');

    if (minPriceInput) newParams.set('min_price', minPriceInput);
    else newParams.delete('min_price');

    if (maxPriceInput) newParams.set('max_price', maxPriceInput);
    else newParams.delete('max_price');

    newParams.set('page', '1');
    setSearchParams(newParams);
    setMobileFiltersOpen(false);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams({});
    setMobileFiltersOpen(false);
  };

  const handlePageChange = (newPage) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', newPage.toString());
    setSearchParams(newParams);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentCategory = searchParams.get('category') || '';
  const currentSort = searchParams.get('sort') || 'newest';
  const isFeatured = searchParams.get('featured') === 'true';
  const isBestseller = searchParams.get('bestseller') === 'true';

  return (
    <div className="shop container">
      {/* ── HEADER ── */}
      <header className="shop__header">
        <div>
          <h1 className="shop__title">Cửa Hàng Thời Trang</h1>
          <p className="shop__count">Hiển thị {products.length} trong số {pagination.total} sản phẩm</p>
        </div>
        
        <div className="shop__controls">
          <button 
            className="btn btn-secondary btn-sm shop__filter-toggle"
            style={{ display: 'none', gap: '8px', alignItems: 'center' }} 
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
          >
            <SlidersHorizontal size={16} /> Bộ lọc
          </button>
          
          <select 
            className="shop__sort form-select"
            value={currentSort}
            onChange={(e) => updateParam('sort', e.target.value)}
          >
            <option value="newest">Mới nhất</option>
            <option value="price_asc">Giá: Thấp đến Cao</option>
            <option value="price_desc">Giá: Cao đến Thấp</option>
            <option value="bestseller">Bán chạy nhất</option>
            <option value="name_asc">Tên: A-Z</option>
          </select>
        </div>
      </header>

      {/* ── BODY ── */}
      <div className="shop__body">
        {/* FILTERS COLUMN */}
        <aside className={`shop__filters ${mobileFiltersOpen ? 'shop__filters--open' : ''}`}>
          <div className="shop__filters-header">
            <h3>Bộ lọc tìm kiếm</h3>
            <button className="filter-btn" style={{ width: 'auto', padding: '4px' }} onClick={handleResetFilters}>
              <RefreshCw size={14} style={{ marginRight: '4px' }} /> Xóa lọc
            </button>
          </div>

          {/* Search bar */}
          <div className="filter-group" style={{ borderTop: 'none', paddingTop: '0' }}>
            <h4>Tìm sản phẩm</h4>
            <form onSubmit={handleApplyFilters} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                placeholder="Nhập từ khóa..."
                className="form-control"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                style={{ fontSize: '0.87rem' }}
              />
              <button type="submit" className="btn btn-primary" style={{ padding: '8px 12px' }}>
                <Search size={16} />
              </button>
            </form>
          </div>

          {/* Categories */}
          <div className="filter-group">
            <h4>Danh Mục</h4>
            <ul>
              <li>
                <button 
                  className={`filter-btn ${!currentCategory ? 'active' : ''}`}
                  onClick={() => updateParam('category', '')}
                >
                  Tất cả sản phẩm
                </button>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button 
                    className={`filter-btn ${currentCategory === cat.slug ? 'active' : ''}`}
                    onClick={() => updateParam('category', cat.slug)}
                  >
                    {cat.name}
                    <span>({cat.product_count})</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Price Range */}
          <div className="filter-group">
            <h4>Mức giá (VND)</h4>
            <form onSubmit={handleApplyFilters}>
              <div className="price-range">
                <input
                  type="number"
                  placeholder="Min"
                  className="form-control"
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                />
                <span>-</span>
                <input
                  type="number"
                  placeholder="Max"
                  className="form-control"
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary w-100" style={{ fontSize: '0.82rem', padding: '8px' }}>
                Áp dụng giá
              </button>
            </form>
          </div>

          {/* Quick Filters */}
          <div className="filter-group">
            <h4>Bộ lọc nhanh</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.87rem', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={isFeatured}
                  onChange={(e) => updateParam('featured', e.target.checked ? 'true' : '')} 
                />
                Sản phẩm nổi bật
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.87rem', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={isBestseller}
                  onChange={(e) => updateParam('bestseller', e.target.checked ? 'true' : '')} 
                />
                Sản phẩm bán chạy
              </label>
            </div>
          </div>
        </aside>

        {/* PRODUCTS GRID */}
        <main>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
              <div className="spinner" />
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)' }}>
              <h3 style={{ marginBottom: '12px' }}>Không tìm thấy sản phẩm nào</h3>
              <p style={{ color: 'var(--color-text-muted)' }}>Bạn thử xóa bộ lọc hoặc tìm kiếm từ khóa khác xem nhé.</p>
              <button className="btn btn-primary" style={{ marginTop: '20px' }} onClick={handleResetFilters}>
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '24px' }}>
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.total_pages > 1 && (
                <div className="pagination">
                  <button 
                    className="pagination__btn"
                    disabled={pagination.page === 1}
                    onClick={() => handlePageChange(pagination.page - 1)}
                  >
                    &laquo;
                  </button>
                  {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      className={`pagination__btn ${pagination.page === p ? 'active' : ''}`}
                      onClick={() => handlePageChange(p)}
                    >
                      {p}
                    </button>
                  ))}
                  <button 
                    className="pagination__btn"
                    disabled={pagination.page === pagination.total_pages}
                    onClick={() => handlePageChange(pagination.page + 1)}
                  >
                    &raquo;
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* CSS fix for filter toggle button on small screens */}
      <style>{`
        @media (max-width: 900px) {
          .shop__filter-toggle {
            display: flex !important;
          }
        }
      `}</style>
    </div>
  );
}
