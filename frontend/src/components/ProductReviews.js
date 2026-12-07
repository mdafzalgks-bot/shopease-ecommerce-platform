import React, { useEffect, useState } from 'react';
import api from '../api/axios';

const ProductReviews = ({ productId }) => {
  const [data, setData] = useState({ avg_rating: 0, count: 0, reviews: [] });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');

  const loadReviews = async () => {
    try {
      const res = await api.get(`/products/${productId}/reviews/`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (productId) loadReviews();
  }, [productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/products/${productId}/reviews/`, { rating, comment });
      setComment('');
      setMsg('Review posted!');
      loadReviews();
    } catch (err) {
      setMsg('Please login to submit a review.');
    }
  };

  return (
    <div style={{ marginTop: '32px', borderTop: '1px solid #e5e7eb', paddingTop: '20px' }}>
      <h3>Customer Reviews ({data.avg_rating} ★ | {data.count} ratings)</h3>

      <form onSubmit={handleSubmit} style={{ margin: '16px 0', display: 'flex', flexDirection: 'column', gap: '10px', maxWidth: '500px' }}>
        <select value={rating} onChange={(e) => setRating(Number(e.target.value))} style={{ padding: '8px', borderRadius: '6px' }}>
          <option value={5}>★★★★★ (5 - Excellent)</option>
          <option value={4}>★★★★☆ (4 - Very Good)</option>
          <option value={3}>★★★☆☆ (3 - Good)</option>
          <option value={2}>★★☆☆☆ (2 - Fair)</option>
          <option value={1}>★☆☆☆☆ (1 - Poor)</option>
        </select>
        <textarea
          rows="3"
          placeholder="Write your product experience..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          required
          style={{ padding: '10px', borderRadius: '6px', border: '1px solid #d1d5db' }}
        />
        <button type="submit" style={{ padding: '10px', background: '#111827', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
          Submit Review
        </button>
        {msg && <p style={{ color: '#15803d', fontSize: '14px' }}>{msg}</p>}
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
        {data.reviews.map((r) => (
          <div key={r.id} style={{ background: '#f9fafb', padding: '12px 16px', borderRadius: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>{r.user_name}</strong>
              <span style={{ color: '#f59e0b' }}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
            </div>
            <p style={{ margin: '6px 0' }}>{r.comment}</p>
            <small style={{ color: '#6b7280' }}>{r.created_at}</small>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductReviews;