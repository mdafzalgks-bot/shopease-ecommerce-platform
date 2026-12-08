import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [ordering, setOrdering] = useState('');
  const [addedProductId, setAddedProductId] = useState(null);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const API_ORIGIN = (process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api').replace(/\/api\/?$/, '');

const formatImageUrl = (imgPath) => {
  if (!imgPath) return 'https://via.placeholder.com/200x150?text=No+Image';
  if (imgPath.startsWith('http')) return imgPath;
  return `${API_ORIGIN}${imgPath}`;
};

  useEffect(() => {
    api.get('/categories/').then((res) => setCategories(res.data));
  }, []);

  useEffect(() => {
    if (user) {
      api.get('/wishlist/')
        .then((res) => setWishlistIds(res.data.product_ids || []))
        .catch(() => {});
    } else {
      setWishlistIds([]);
    }
  }, [user]);

  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (selectedCategory) params.category = selectedCategory;
    if (ordering) params.ordering = ordering;

    api.get('/products/', { params }).then((res) => setProducts(res.data));
  }, [search, selectedCategory, ordering]);

  const handleAddToCart = async (productId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await api.post('/cart/add/', { product_id: productId, quantity: 1 });
      setAddedProductId(productId);
      setTimeout(() => setAddedProductId(null), 1200);
    } catch (err) {
      alert(err.response?.data?.error || 'Could not add to cart');
    }
  };

  const handleToggleWishlist = async (productId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post('/wishlist/toggle/', { product_id: productId });
      setWishlistIds(res.data.product_ids || []);
    } catch (err) {
      alert('Could not update wishlist');
    }
  };

  const getDiscountPercent = (price, discountPrice) => {
    const p = parseFloat(price);
    const d = parseFloat(discountPrice);
    if (!d || !p || d >= p) return 0;
    return Math.round(((p - d) / p) * 100);
  };

  return (
    <div className="container">
      {/* Compact Bordered Search & Filter Toolbar */}
      <div className="filters-bar">
        <div className="filter-group search-group">
          <span className="filter-icon">🔍</span>
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="clear-search-btn"
              onClick={() => setSearch('')}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        <div className="filter-group">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <select value={ordering} onChange={(e) => setOrdering(e.target.value)}>
            <option value="">Sort By: Featured</option>
            <option value="price">Price: Low to High</option>
            <option value="-price">Price: High to Low</option>
            <option value="-created_at">Newest First</option>
          </select>
        </div>
      </div>

      {/* Compact Product Grid */}
      <div className="product-grid">
        {products.length === 0 ? (
          <div className="empty-state-box">
            <h3>No products found</h3>
            <p>Try clearing your search or switching categories.</p>
          </div>
        ) : (
          products.map((product) => {
            const isSaved = wishlistIds.includes(product.id);
            const discountPercent = getDiscountPercent(product.price, product.discount_price);
            const justAdded = addedProductId === product.id;

            return (
              <div key={product.id} className="product-card">
                {discountPercent > 0 && (
                  <span className="discount-badge">{discountPercent}% OFF</span>
                )}

                <button
                  onClick={() => handleToggleWishlist(product.id)}
                  title={isSaved ? 'Remove from Wishlist' : 'Add to Wishlist'}
                  className={`wishlist-btn ${isSaved ? 'saved' : ''}`}
                >
                  {isSaved ? '❤️' : '🤍'}
                </button>

                <Link to={`/product/${product.id}`} className="product-img-wrap">
                  <img
                    src={formatImageUrl(product.image)}
                    alt={product.name}
                  />
                </Link>

                <div className="product-card-body">
                  <span className="badge">{product.category_name}</span>

                  <h3 className="product-title">
                    <Link to={`/product/${product.id}`}>{product.name}</Link>
                  </h3>

                  <div className="price-box">
                    <span className="price">₹{product.effective_price}</span>
                    {product.discount_price && (
                      <span className="old-price">₹{product.price}</span>
                    )}
                  </div>

                  <p className={`stock-info ${product.stock > 0 ? 'in-stock' : 'out-stock'}`}>
                    {product.stock > 0 ? `● In Stock (${product.stock})` : '● Out of Stock'}
                  </p>

                  <button
                    onClick={() => handleAddToCart(product.id)}
                    disabled={product.stock === 0}
                    className={`btn-primary add-cart-btn ${justAdded ? 'added-success' : ''}`}
                  >
                    {product.stock === 0
                      ? 'Unavailable'
                      : justAdded
                      ? '✓ Added to Cart'
                      : '🛒 Add to Cart'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Home;