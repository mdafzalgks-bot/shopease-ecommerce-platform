import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const Checkout = () => {
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [couponCode, setCouponCode] = useState('');
  const [showGateway, setShowGateway] = useState(false);
  const [upiId, setUpiId] = useState('afzal@okicici');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8842');
  const [processing, setProcessing] = useState(false);
  const [newAddr, setNewAddr] = useState({
    full_name: '', phone: '', street_address: '', city: '', state: '', pincode: '', is_default: true
  });
  const navigate = useNavigate();

  const fetchAddresses = () => {
    api.get('/auth/addresses/').then((res) => {
      setAddresses(res.data);
      if (res.data.length > 0) setSelectedAddress(res.data[0].id);
    });
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

 const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/addresses/', newAddr);
      setAddresses((prev) => [...prev, res.data]);
      setSelectedAddress(res.data.id);
      setNewAddr({
        full_name: '',
        phone: '',
        street_address: '',
        city: '',
        state: '',
        pincode: '',
        is_default: true,
      });
    } catch (err) {
      console.error('Address error:', err.response?.data || err.message);
      const errorDetail = err.response?.data
        ? JSON.stringify(err.response.data)
        : 'Failed to add address. Please check all fields.';
      alert(errorDetail);
    }
  };

  const submitOrderToBackend = async () => {
    setProcessing(true);
    try {
      await api.post('/orders/create/', {
        address_id: selectedAddress,
        payment_method: paymentMethod,
        coupon_code: couponCode || null,
      });
      setShowGateway(false);
      alert(`Order placed successfully via ${paymentMethod}!`);
      navigate('/orders');
    } catch (err) {
      alert(err.response?.data?.error || 'Order failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handlePlaceOrder = () => {
    if (!selectedAddress) {
      alert('Please select or add a delivery address.');
      return;
    }
    if (paymentMethod === 'UPI' || paymentMethod === 'CARD') {
      setShowGateway(true);
    } else {
      submitOrderToBackend();
    }
  };

  return (
    <div className="container">
      <h2>Checkout</h2>
      <div className="checkout-grid">
        <div>
          <h3>1. Select Delivery Address</h3>
          {addresses.map((addr) => (
            <label key={addr.id} className="address-card">
              <input
                type="radio"
                name="address"
                value={addr.id}
                checked={String(selectedAddress) === String(addr.id)}
                onChange={(e) => setSelectedAddress(e.target.value)}
              />
              <div>
                <strong>{addr.full_name}</strong> ({addr.phone})<br />
                {addr.street_address}, {addr.city}, {addr.state} - {addr.pincode}
              </div>
            </label>
          ))}

          <h4>Add New Address</h4>
          <form onSubmit={handleAddAddress} className="address-form">
            <input type="text" placeholder="Full Name" value={newAddr.full_name} onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })} required />
            <input type="text" placeholder="Phone" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} required />
            <input type="text" placeholder="Street Address" value={newAddr.street_address} onChange={(e) => setNewAddr({ ...newAddr, street_address: e.target.value })} required />
            <input type="text" placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} required />
            <input type="text" placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} required />
            <input type="text" placeholder="Pincode" value={newAddr.pincode} onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })} required />
            <button type="submit" className="btn-secondary">Save Address</button>
          </form>
        </div>

        <div>
          <h3>2. Payment & Coupon</h3>
          <div className="form-group">
            <label>Payment Method:</label>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="COD">Cash on Delivery (COD)</option>
              <option value="UPI">UPI (Razorpay Test Gateway)</option>
              <option value="CARD">Credit / Debit Card (Razorpay Test Gateway)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Coupon Code (Try: SAVE10 or FLAT200):</label>
            <input
              type="text"
              placeholder="Enter coupon code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
          </div>
          <button onClick={handlePlaceOrder} disabled={processing} className="btn-primary">
            {paymentMethod === 'COD' ? 'Place Order (COD)' : `Proceed to Pay (${paymentMethod})`}
          </button>
        </div>
      </div>

      {showGateway && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', width: '360px', maxWidth: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0 }}>ShopEase Secure Pay</h3>
              <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>
                TEST MODE
              </span>
            </div>

            {paymentMethod === 'UPI' ? (
              <div className="form-group">
                <label>Enter UPI ID:</label>
                <input type="text" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
              </div>
            ) : (
              <div className="form-group">
                <label>Card Number:</label>
                <input type="text" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} />
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <button onClick={submitOrderToBackend} disabled={processing} className="btn-primary" style={{ flex: 1 }}>
                {processing ? 'Verifying...' : 'Confirm & Pay Now'}
              </button>
              <button
                onClick={() => setShowGateway(false)}
                disabled={processing}
                style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #d1d5db', background: '#f9fafb', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Checkout;