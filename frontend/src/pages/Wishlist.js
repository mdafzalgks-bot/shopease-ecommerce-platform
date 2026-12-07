import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const Wishlist = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = async () => {
    try {
      const res = await api.get('/wishlist/');
      setProducts(res.data.products || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  const handleRemove = async (productId) => {
    await api.post('/wishlist/toggle/', { product_id: productId });
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleMoveToCart = async (product) => {
    await api.post('/cart/add/', { product_id: product.id, quantity: 1 });
    await handleRemove(product.id);
    alert(`${product.name} moved to cart!`);
  };

  if (loading) return <p className="loading-text">Loading wishlist...</p>;

  return (
    <div style={{ padding: '24px 0' }}>
      <h2>My Wishlist ({products.length})</h2>
      {products.length === 0 ? (
        <p>Your wishlist is empty. <Link to="/">Browse products</Link></p>
      ) : (
        <div className="product-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '20px', marginTop: '16px' }}>
          {products.map((p) => (
            <div key={p.id} className="product-card" style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '16px', background: '#fff' }}>
              <img src={p.image} alt={p.name} style={{ width: '100%', height: '180px', objectFit: 'contain' }} />
              <h4 style={{ margin: '10px 0 6px' }}>{p.name}</h4>
              <p style={{ fontWeight: 'bold', color: '#111827' }}>₹{p.discount_price || p.price}</p>
              <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                <button onClick={() => handleMoveToCart(p)} style={{ flex: 1, padding: '8px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                  Move to Cart
                </button>
                <button onClick={() => handleRemove(p.id)} style={{ padding: '8px 12px', background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Wishlist;