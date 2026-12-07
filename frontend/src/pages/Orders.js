import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const TRACKING_STEPS = [
  { key: 'PLACED', label: 'Order Placed', desc: 'Your order has been confirmed.' },
  { key: 'PACKED', label: 'Packed', desc: 'Seller has packed your items.' },
  { key: 'SHIPPED', label: 'Shipped', desc: 'Package is in transit.' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', desc: 'Courier partner is on the way.' },
  { key: 'DELIVERED', label: 'Delivered', desc: 'Package delivered successfully.' },
];

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/orders/');
      setOrders(res.data);
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancellingId(orderId);
    try {
      const res = await api.post(`/orders/${orderId}/cancel/`);
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? res.data : order))
      );
    } catch (err) {
      alert(err.response?.data?.error || 'Could not cancel this order.');
    } finally {
      setCancellingId(null);
    }
  };

  const getStepIndex = (status) => {
    const index = TRACKING_STEPS.findIndex((step) => step.key === status);
    return index === -1 ? 0 : index;
  };

  const formatImageUrl = (imgPath) => {
    if (!imgPath) return 'https://via.placeholder.com/72?text=Item';
    if (imgPath.startsWith('http')) return imgPath;
    return `http://127.0.0.1:8000${imgPath}`;
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '2rem 0' }}>
        <h2>My Orders</h2>
        <p>Loading your orders...</p>
      </div>
    );
  }

  return (
    <div className="container orders-page">
      <div className="orders-page-header">
        <h2>My Orders ({orders.length})</h2>
        <button className="btn-outline" onClick={fetchOrders}>
          Refresh Status
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="empty-orders-box">
          <h3>You haven't placed any orders yet.</h3>
          <p>Explore our store and place your first order to track live delivery updates here.</p>
        </div>
      ) : (
        orders.map((order) => {
          const isCancelled = order.order_status === 'CANCELLED';
          const currentStep = getStepIndex(order.order_status);
          const canCancel = !['DELIVERED', 'CANCELLED'].includes(order.order_status);

          return (
            <div key={order.id} className="fk-order-card">
              {/* Top Summary Bar */}
              <div className="fk-order-top">
                <div>
                  <span className="fk-order-id">Order #{order.id}</span>
                  <span className="fk-order-meta">
                    Placed on {new Date(order.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="fk-order-badges">
                  <span className="fk-pay-badge">
                    {order.payment_method} • {order.payment_status}
                  </span>
                  <span className={`fk-status-pill status-${order.order_status.toLowerCase()}`}>
                    {order.order_status.replaceAll('_', ' ')}
                  </span>
                </div>
              </div>

              {/* Flipkart-Style Visual Progress Tracker */}
              {isCancelled ? (
                <div className="fk-cancelled-banner">
                  <strong>Order Cancelled</strong> — Product stock has been restored.
                </div>
              ) : (
                <div className="fk-tracker">
                  {TRACKING_STEPS.map((step, idx) => {
                    const isCompleted = idx <= currentStep;
                    const isCurrent = idx === currentStep;
                    return (
                      <div
                        key={step.key}
                        className={`fk-step ${isCompleted ? 'completed' : ''} ${
                          isCurrent ? 'current' : ''
                        }`}
                      >
                        <div className="fk-step-line-wrap">
                          <div className="fk-step-dot">{isCompleted ? '✓' : idx + 1}</div>
                          {idx < TRACKING_STEPS.length - 1 && (
                            <div
                              className={`fk-step-bar ${
                                idx < currentStep ? 'completed' : ''
                              }`}
                            />
                          )}
                        </div>
                        <div className="fk-step-label">{step.label}</div>
                        {isCurrent && <div className="fk-step-desc">{step.desc}</div>}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Courier & Tracking Info (if updated by Owner) */}
              {(order.courier_name || order.tracking_id) && (
                <div className="fk-courier-box">
                  <span>
                    <strong>Courier:</strong> {order.courier_name || 'Assigned Partner'}
                  </span>
                  {order.tracking_id && (
                    <span>
                      <strong>Tracking ID:</strong> {order.tracking_id}
                    </span>
                  )}
                </div>
              )}

              {/* Ordered Products List */}
              <div className="fk-items-list">
                {order.items.map((item) => (
                  <div key={item.id} className="fk-item-row">
                    <img
                      src={formatImageUrl(item.product_image)}
                      alt={item.product_name}
                      className="fk-item-img"
                    />
                    <div className="fk-item-info">
                      <h4>{item.product_name}</h4>
                      <p>Qty: {item.quantity}</p>
                    </div>
                    <div className="fk-item-price">
                      ₹{(Number(item.price_at_purchase) * item.quantity).toFixed(2)}
                      <small>₹{item.price_at_purchase} each</small>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Address + Bottom Actions */}
              <div className="fk-order-footer">
                <div className="fk-address-summary">
                  {order.shipping_address && (
                    <p>
                      <strong>Deliver to:</strong> {order.shipping_address.full_name} (
                      {order.shipping_address.phone}) — {order.shipping_address.street_address},{' '}
                      {order.shipping_address.city}, {order.shipping_address.state} -{' '}
                      {order.shipping_address.pincode}
                    </p>
                  )}
                </div>

                <div className="fk-footer-right">
                  <div className="fk-total">
                    {Number(order.discount_amount) > 0 && (
                      <span className="fk-discount">
                        Saved ₹{order.discount_amount}
                      </span>
                    )}
                    <strong>Total: ₹{order.total_amount}</strong>
                  </div>

                  <div className="fk-actions">
                    <button
                      className="btn-outline"
                      onClick={() => setInvoiceOrder(order)}
                    >
                      View Invoice
                    </button>
                    {canCancel && (
                      <button
                        className="btn-cancel-order"
                        disabled={cancellingId === order.id}
                        onClick={() => handleCancelOrder(order.id)}
                      >
                        {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })
      )}

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div className="fk-modal-backdrop" onClick={() => setInvoiceOrder(null)}>
          <div className="fk-modal" onClick={(e) => e.stopPropagation()}>
            <div className="fk-modal-header">
              <h3>Tax Invoice — Order #{invoiceOrder.id}</h3>
              <button className="btn-outline" onClick={() => setInvoiceOrder(null)}>
                ✕
              </button>
            </div>
            <p>
              <strong>Customer:</strong> {invoiceOrder.customer_name} ({invoiceOrder.customer_email})
            </p>
            <p>
              <strong>Order Date:</strong>{' '}
              {new Date(invoiceOrder.created_at).toLocaleString('en-IN')}
            </p>
            {invoiceOrder.shipping_address && (
              <p>
                <strong>Shipping Address:</strong> {invoiceOrder.shipping_address.full_name},{' '}
                {invoiceOrder.shipping_address.street_address},{' '}
                {invoiceOrder.shipping_address.city} - {invoiceOrder.shipping_address.pincode}
              </p>
            )}
            <hr />
            <table className="fk-invoice-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Unit Price</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoiceOrder.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.product_name}</td>
                    <td>{item.quantity}</td>
                    <td>₹{item.price_at_purchase}</td>
                    <td>₹{(Number(item.price_at_purchase) * item.quantity).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="fk-invoice-totals">
              <p>Subtotal: ₹{invoiceOrder.subtotal}</p>
              <p>Discount: -₹{invoiceOrder.discount_amount}</p>
              <h4>Grand Total: ₹{invoiceOrder.total_amount}</h4>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '1rem' }}>
              <button className="btn-primary" onClick={() => window.print()}>
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;