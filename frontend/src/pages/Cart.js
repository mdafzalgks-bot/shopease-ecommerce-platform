import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const Cart = () => {
  const [items, setItems] = useState([]);
  const navigate = useNavigate();

 const API_ORIGIN = (process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api').replace(/\/api\/?$/, '');

const formatImageUrl = (imgPath) => {
  if (!imgPath) return 'https://via.placeholder.com/200x150?text=No+Image';
  if (imgPath.startsWith('http')) return imgPath;
  return `${API_ORIGIN}${imgPath}`;
};

  const fetchCart = () => {
    if (!localStorage.getItem('access_token')) {
      navigate('/login');
      return;
    }
    api.get('/cart/')
      .then((res) => setItems(res.data))
      .catch(() => setItems([]));
  };

  useEffect(() => {
    fetchCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateQuantity = async (item, newQty) => {
    try {
      if (newQty <= 0) {
        await api.delete(`/cart/remove/${item.id}/`);
      } else {
        await api.post('/cart/add/', {
          product_id: item.product,
          variant_id: item.variant,
          quantity: newQty,
        });
      }
      fetchCart();
    } catch (err) {
      alert(err.response?.data?.error || 'Could not update cart quantity');
    }
  };

  const total = items.reduce(
    (sum, item) => sum + Number(item.unit_price) * item.quantity,
    0
  );

  return (
    <div className="container">
      <h2>Shopping Cart ({items.length})</h2>
      {items.length === 0 ? (
        <div className="empty-state-box" style={{ marginTop: '1.25rem' }}>
          <h3>Your cart is empty</h3>
          <p style={{ margin: '0.5rem 0 1rem' }}>
            Add products from the store to see them here with their images.
          </p>
          <Link
            to="/"
            className="btn-primary"
            style={{ textDecoration: 'none', display: 'inline-block' }}
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <>
          <div className="cart-list">
            {items.map((item) => (
              <div key={item.id} className="cart-item">
                <div className="cart-item-left">
                  <Link to={`/product/${item.product}`} className="cart-item-img-wrap">
                    <img
                      src={formatImageUrl(item.product_image)}
                      alt={item.product_name}
                    />
                  </Link>
                  <div className="cart-item-details">
                    <h4>
                      <Link to={`/product/${item.product}`}>{item.product_name}</Link>
                    </h4>
                    <p>Unit Price: ₹{item.unit_price}</p>
                  </div>
                </div>

                <div className="cart-item-right">
                  <div className="qty-controls">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item, item.quantity - 1)}
                      title="Decrease quantity"
                    >
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item, item.quantity + 1)}
                      title="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <div className="cart-item-subtotal">
                    <strong>₹{(Number(item.unit_price) * item.quantity).toFixed(2)}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <div>
              <span style={{ color: '#64748b', fontSize: '0.9rem' }}>Grand Total</span>
              <h3>₹{total.toFixed(2)}</h3>
            </div>
            <button onClick={() => navigate('/checkout')} className="btn-primary">
              Proceed to Checkout →
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Cart;