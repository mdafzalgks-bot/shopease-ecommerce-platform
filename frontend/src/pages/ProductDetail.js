import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import ProductReviews from '../components/ProductReviews';

const ProductDetail = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const fetchProduct = () => {
    api.get(`/products/${id}/`).then((res) => setProduct(res.data));
  };

  useEffect(() => {
    fetchProduct();
    if (user) {
      api.get('/wishlist/')
        .then((res) => {
          const ids = res.data.product_ids || [];
          setWishlisted(ids.includes(Number(id)));
        })
        .catch(() => {});
    }
  }, [id, user]);

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await api.post('/cart/add/', {
        product_id: product.id,
        variant_id: selectedVariant || null,
        quantity: Number(quantity),
      });
      alert('Added to cart!');
    } catch (err) {
      alert(err.response?.data?.error || 'Error adding to cart');
    }
  };

  const handleWishlistToggle = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post('/wishlist/toggle/', { product_id: product.id });
      setWishlisted(res.data.wishlisted);
    } catch (err) {
      alert('Could not update wishlist');
    }
  };

  if (!product) return <div className="container">Loading product...</div>;

  return (
    <div className="container">
      <div className="detail-card">
        <img
          src={product.image || 'https://via.placeholder.com/350x280?text=Product'}
          alt={product.name}
          className="detail-img"
        />
        <div className="detail-info">
          <span className="badge">{product.category_name}</span>
          <h2>{product.name}</h2>
          <p className="detail-desc">{product.description}</p>
          <div className="price-box">
            <span className="price">₹{product.effective_price}</span>
            {product.discount_price && <span className="old-price">₹{product.price}</span>}
          </div>

          {product.variants && product.variants.length > 0 && (
            <div className="form-group">
              <label>Select Variant:</label>
              <select value={selectedVariant} onChange={(e) => setSelectedVariant(e.target.value)}>
                <option value="">Default</option>
                {product.variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.color} {v.size} (Stock: {v.stock})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label>Quantity:</label>
            <input
              type="number"
              min="1"
              max={product.stock}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <button onClick={handleAddToCart} className="btn-primary">
              Add to Cart
            </button>
            <button
              onClick={handleWishlistToggle}
              style={{
                padding: '10px 16px',
                borderRadius: '6px',
                border: '1px solid #ef4444',
                background: wishlisted ? '#fee2e2' : '#fff',
                color: '#dc2626',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              {wishlisted ? '❤️ Wishlisted' : '🤍 Add to Wishlist'}
            </button>
          </div>
        </div>
      </div>

      <ProductReviews productId={product.id} />
    </div>
  );
};

export default ProductDetail;