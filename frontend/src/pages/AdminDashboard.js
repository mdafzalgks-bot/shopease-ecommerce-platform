import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const ORDER_STATUSES = [
  { value: 'PLACED', label: 'Order Placed' },
  { value: 'PACKED', label: 'Packed' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('orders');
  const [stats, setStats] = useState({
    total_revenue: 0,
    total_orders: 0,
    total_products: 0,
    pending_deliveries: 0,
    low_stock_count: 0,
  });
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Order Filters & Printable GST Invoice Modal
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  // New Product Form State
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: '',
    description: '',
    price: '',
    discount_price: '',
    stock: '',
    is_featured: false,
  });
  const [productImage, setProductImage] = useState(null);
  const [submittingProduct, setSubmittingProduct] = useState(false);

  // Quick Add Category State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  // Inline Stock Edit State
  const [stockDrafts, setStockDrafts] = useState({});

  // Full Product Edit Modal State
  const [editingProduct, setEditingProduct] = useState(null);
  const [editImage, setEditImage] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, catRes] = await Promise.all([
        api.get('/admin-dashboard/'),
        api.get('/categories/'),
      ]);
      setStats(dashRes.data.stats);
      setOrders(dashRes.data.orders);
      setProducts(dashRes.data.products);
      setCategories(catRes.data);

      const drafts = {};
      dashRes.data.products.forEach((p) => {
        drafts[p.id] = p.stock;
      });
      setStockDrafts(drafts);

      if (catRes.data.length > 0 && !newProduct.category) {
        setNewProduct((prev) => ({ ...prev, category: catRes.data[0].id }));
      }
    } catch (err) {
      setError(
        err.response?.status === 403
          ? 'Access Denied: Only Admin/Staff users can view the Owner Dashboard.'
          : 'Failed to load dashboard data. Make sure the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      const res = await api.patch(`/admin-dashboard/orders/${orderId}/`, {
        order_status: newStatus,
      });
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? res.data : order))
      );
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update order status.');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setAddingCategory(true);
    try {
      const res = await api.post('/categories/', { name: newCategoryName.trim() });
      setNewCategoryName('');
      await fetchDashboardData();
      if (res.data?.id) {
        setNewProduct((prev) => ({ ...prev, category: res.data.id }));
      }
      alert(`Category "${res.data.name}" added!`);
    } catch (err) {
      alert('Failed to add category. Ensure backend store/views.py allows POST on /categories/.');
    } finally {
      setAddingCategory(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setSubmittingProduct(true);
    try {
      const formData = new FormData();
      formData.append('name', newProduct.name);
      formData.append('category', newProduct.category);
      formData.append('description', newProduct.description);
      formData.append('price', newProduct.price);
      if (newProduct.discount_price) {
        formData.append('discount_price', newProduct.discount_price);
      }
      formData.append('stock', newProduct.stock);
      formData.append('is_featured', newProduct.is_featured);
      formData.append('is_active', true);
      if (productImage) {
        formData.append('image', productImage);
      }

      await api.post('/admin/products/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setNewProduct({
        name: '',
        category: categories[0]?.id || '',
        description: '',
        price: '',
        discount_price: '',
        stock: '',
        is_featured: false,
      });
      setProductImage(null);
      fetchDashboardData();
      alert('Product added successfully!');
    } catch (err) {
      alert('Failed to add product. Please check all required fields.');
    } finally {
      setSubmittingProduct(false);
    }
  };

  const openEditModal = (product) => {
    setEditingProduct({
      id: product.id,
      name: product.name,
      category: product.category,
      description: product.description || '',
      price: product.price,
      discount_price: product.discount_price || '',
      stock: product.stock,
      is_featured: Boolean(product.is_featured),
    });
    setEditImage(null);
  };

  const handleSaveEditedProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingEdit(true);
    try {
      const formData = new FormData();
      formData.append('name', editingProduct.name);
      formData.append('category', editingProduct.category);
      formData.append('description', editingProduct.description);
      formData.append('price', editingProduct.price);
      formData.append('discount_price', editingProduct.discount_price || '');
      formData.append('stock', editingProduct.stock);
      formData.append('is_featured', editingProduct.is_featured);
      if (editImage) {
        formData.append('image', editImage);
      }

      await api.patch(`/admin/products/${editingProduct.id}/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setEditingProduct(null);
      setEditImage(null);
      fetchDashboardData();
      alert('Product updated successfully!');
    } catch (err) {
      alert('Failed to update product details.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleUpdateStock = async (productId) => {
    const updatedStock = Number(stockDrafts[productId]);
    if (Number.isNaN(updatedStock) || updatedStock < 0) {
      alert('Please enter a valid stock quantity.');
      return;
    }
    try {
      await api.patch(`/admin/products/${productId}/`, { stock: updatedStock });
      fetchDashboardData();
      alert('Stock updated!');
    } catch (err) {
      alert('Failed to update stock.');
    }
  };

  const handleDeleteProduct = async (productId, productName) => {
    if (!window.confirm(`Delete "${productName}" permanently?`)) return;
    try {
      await api.delete(`/admin/products/${productId}/`);
      fetchDashboardData();
    } catch (err) {
      alert('Cannot delete this product because it is linked to existing orders.');
    }
  };

 const API_ORIGIN = (process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api').replace(/\/api\/?$/, '');

  const formatImageUrl = (imgPath) => {
    if (!imgPath) return 'https://via.placeholder.com/200x150?text=No+Image';
    if (imgPath.startsWith('http')) return imgPath;
    return `${API_ORIGIN}${imgPath}`;
  };

  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      statusFilter === 'ALL' || order.order_status === statusFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(order.id).includes(q) ||
      (order.customer_name && order.customer_name.toLowerCase().includes(q)) ||
      (order.customer_email && order.customer_email.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  if (loading) {
    return (
      <div className="container admin-page">
        <h2>Owner / Admin Dashboard</h2>
        <p>Loading store analytics, orders, and inventory...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container admin-page">
        <div className="admin-error-box">{error}</div>
      </div>
    );
  }

  return (
    <div className="container admin-page">
      <div className="admin-header">
        <div>
          <h2>Owner & Store Management Dashboard</h2>
          <p className="admin-subtitle">
            Monitor live sales, print GST tax invoices, update delivery status, and manage inventory
          </p>
        </div>
        <button className="btn-outline" onClick={fetchDashboardData}>
          ↻ Refresh Data
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <span>Total Revenue</span>
          <h3>₹{Number(stats.total_revenue).toLocaleString('en-IN')}</h3>
        </div>
        <div className="admin-kpi-card">
          <span>Total Orders</span>
          <h3>{stats.total_orders}</h3>
        </div>
        <div className="admin-kpi-card">
          <span>Pending Deliveries</span>
          <h3>{stats.pending_deliveries}</h3>
        </div>
        <div className="admin-kpi-card">
          <span>Total Products</span>
          <h3>{stats.total_products}</h3>
        </div>
        <div className={`admin-kpi-card ${stats.low_stock_count > 0 ? 'kpi-alert' : ''}`}>
          <span>Low Stock Alerts (≤10)</span>
          <h3>{stats.low_stock_count}</h3>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="admin-tabs">
        <button
          className={`admin-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          Customer Orders ({orders.length})
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          Products & Inventory ({products.length})
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'add-product' ? 'active' : ''}`}
          onClick={() => setActiveTab('add-product')}
        >
          + Add New Product & Category
        </button>
      </div>

      {/* TAB 1: Customer Orders, Delivery Status & GST Invoice */}
      {activeTab === 'orders' && (
        <div className="admin-section">
          <div className="filters-bar" style={{ marginBottom: '1.25rem' }}>
            <div className="filter-group search-group">
              <span className="filter-icon">🔍</span>
              <input
                type="text"
                placeholder="Search by Order ID, customer name, or email..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Order Stages ({orders.length})</option>
                {ORDER_STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="empty-state-box">
              <h3>No matching customer orders</h3>
              <p>Try switching the status filter or clearing your search.</p>
            </div>
          ) : (
            filteredOrders.map((order) => (
              <div key={order.id} className="admin-order-card">
                <div className="admin-order-top">
                  <div>
                    <strong>Order #{order.id}</strong> •{' '}
                    <span>
                      {new Date(order.created_at).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <div className="admin-buyer-line">
                      <strong>Buyer:</strong> {order.customer_name} ({order.customer_email}
                      {order.customer_phone ? ` | ${order.customer_phone}` : ''})
                    </div>
                    {order.shipping_address && (
                      <div className="admin-address-line">
                        <strong>Ship To:</strong> {order.shipping_address.full_name},{' '}
                        {order.shipping_address.street_address}, {order.shipping_address.city},{' '}
                        {order.shipping_address.state} - {order.shipping_address.pincode} (Ph:{' '}
                        {order.shipping_address.phone})
                      </div>
                    )}
                  </div>

                  <div className="admin-status-control">
                    <label htmlFor={`status-${order.id}`}>Delivery Stage:</label>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <select
                        id={`status-${order.id}`}
                        value={order.order_status}
                        onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                        className={`admin-status-select status-${order.order_status.toLowerCase()}`}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st.value} value={st.value}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => setInvoiceOrder(order)}
                        title="View & Print GST Tax Invoice"
                      >
                        🧾 Tax Invoice
                      </button>
                    </div>
                    <div className="admin-order-total">
                      Total: <strong>₹{order.total_amount}</strong> ({order.payment_method} •{' '}
                      {order.payment_status})
                    </div>
                  </div>
                </div>

                {/* Ordered Items Summary */}
                <div className="admin-order-items">
                  {order.items.map((item) => (
                    <div key={item.id} className="admin-order-item-pill">
                      <img
                        src={formatImageUrl(item.product_image)}
                        alt={item.product_name}
                      />
                      <span>
                        {item.product_name} <strong>× {item.quantity}</strong> (₹
                        {item.price_at_purchase})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: Products & Stock Inventory */}
      {activeTab === 'inventory' && (
        <div className="admin-section">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Current Stock</th>
                  <th>Quick Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="admin-prod-cell">
                      <img
                        src={formatImageUrl(product.image)}
                        alt={product.name}
                        className="admin-prod-thumb"
                      />
                      <div>
                        <strong>{product.name}</strong>
                        {product.is_low_stock && (
                          <span className="low-stock-tag">Low Stock</span>
                        )}
                      </div>
                    </td>
                    <td>{product.category_name}</td>
                    <td>
                      <strong>₹{product.effective_price}</strong>
                      {product.discount_price && (
                        <small className="strike-price"> ₹{product.price}</small>
                      )}
                    </td>
                    <td>
                      <strong className={product.stock <= 10 ? 'text-danger' : 'text-success'}>
                        {product.stock} units
                      </strong>
                    </td>
                    <td>
                      <div className="stock-edit-group">
                        <input
                          type="number"
                          min="0"
                          value={stockDrafts[product.id] ?? product.stock}
                          onChange={(e) =>
                            setStockDrafts({
                              ...stockDrafts,
                              [product.id]: e.target.value,
                            })
                          }
                          className="stock-input"
                        />
                        <button
                          className="btn-outline"
                          onClick={() => handleUpdateStock(product.id)}
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <button
                          className="btn-outline"
                          onClick={() => openEditModal(product)}
                        >
                          ✏️ Edit
                        </button>
                        <button
                          className="btn-cancel-order"
                          onClick={() => handleDeleteProduct(product.id, product.name)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Add New Category & New Product Form */}
      {activeTab === 'add-product' && (
        <div className="admin-section" style={{ display: 'grid', gap: '1.5rem' }}>
          <form className="admin-product-form" onSubmit={handleCreateCategory}>
            <h3>Quick Add Category</h3>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                required
                placeholder="e.g., Bags & Backpacks, Electronics, Footwear..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                style={{ flex: '1 1 260px' }}
              />
              <button type="submit" className="btn-secondary" disabled={addingCategory}>
                {addingCategory ? 'Adding...' : '+ Add Category'}
              </button>
            </div>
          </form>

          <form className="admin-product-form" onSubmit={handleCreateProduct}>
            <h3>Add New Store Product</h3>

            <div className="form-grid-2">
              <div className="form-group">
                <label>Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Waterproof Laptop School Backpack"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Category *</label>
                <select
                  required
                  value={newProduct.category}
                  onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Product Description *</label>
              <textarea
                rows="3"
                required
                placeholder="Write key product features, material, dimensions, and warranty details..."
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
              />
            </div>

            <div className="form-grid-3">
              <div className="form-group">
                <label>Regular Price (MRP ₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  placeholder="1499"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Discount Offer Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="899 (Optional)"
                  value={newProduct.discount_price}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, discount_price: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Initial Stock Quantity *</label>
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="25"
                  value={newProduct.stock}
                  onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2" style={{ alignItems: 'center' }}>
              <div className="form-group">
                <label>Product Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProductImage(e.target.files[0])}
                />
              </div>

              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newProduct.is_featured}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, is_featured: e.target.checked })
                    }
                  />
                  Feature this product on homepage
                </label>
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={submittingProduct}>
              {submittingProduct ? 'Publishing Product...' : 'Publish Product to Store'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL 1: Inline Full Product Editor */}
      {editingProduct && (
        <div className="fk-modal-backdrop" onClick={() => setEditingProduct(null)}>
          <div className="fk-modal" onClick={(e) => e.stopPropagation()}>
            <div className="fk-modal-header">
              <h3>Edit Product #{editingProduct.id}</h3>
              <button className="btn-outline" onClick={() => setEditingProduct(null)}>
                ✕ Close
              </button>
            </div>

            <form
              className="admin-product-form"
              style={{ border: 'none', padding: 0 }}
              onSubmit={handleSaveEditedProduct}
            >
              <div className="form-grid-2">
                <div className="form-group">
                  <label>Product Name *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <select
                    required
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, category: e.target.value })
                    }
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  rows="3"
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                />
              </div>

              <div className="form-grid-3">
                <div className="form-group">
                  <label>Regular Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Discount Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingProduct.discount_price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        discount_price: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Stock *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Replace Product Image (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditImage(e.target.files[0])}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={savingEdit}>
                  {savingEdit ? 'Saving Changes...' : 'Save Product Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Authentic Printable GST Tax Invoice */}
      {invoiceOrder && (() => {
        const grandTotal = parseFloat(invoiceOrder.total_amount || 0);
        const subtotal = parseFloat(invoiceOrder.subtotal || grandTotal);
        const discount = parseFloat(invoiceOrder.discount_amount || 0);
        const taxableValue = +(grandTotal / 1.18).toFixed(2);
        const gstAmount = +(grandTotal - taxableValue).toFixed(2);
        const invoiceNumber = `INV-${new Date(invoiceOrder.created_at).getFullYear()}-${String(
          invoiceOrder.id
        ).padStart(4, '0')}`;

        return (
          <div className="fk-modal-backdrop" onClick={() => setInvoiceOrder(null)}>
            <div className="fk-modal" onClick={(e) => e.stopPropagation()}>
              <div className="fk-modal-header no-print">
                <h3>Customer Tax Invoice Preview</h3>
                <div style={{ display: 'flex', gap: '0.6rem' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => window.print()}
                  >
                    🖨️ Print / Save PDF Invoice
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setInvoiceOrder(null)}
                  >
                    ✕ Close
                  </button>
                </div>
              </div>

              <div className="tax-invoice-sheet">
                <div className="inv-top-banner">
                  <div>
                    <div className="inv-brand-title">ShopEase Retail Pvt. Ltd.</div>
                    <div className="inv-brand-sub">
                      2nd Floor, Commerce Hub, Marathahalli, Bengaluru - 560037
                      <br />
                      GSTIN: <strong>29AABCS1429B1Z5</strong> | Support: support@shopease.in
                    </div>
                  </div>
                  <div className="inv-doc-badge">
                    <h2>TAX INVOICE</h2>
                    <p>
                      <strong>Invoice No:</strong> {invoiceNumber}
                      <br />
                      <strong>Order ID:</strong> #{invoiceOrder.id}
                      <br />
                      <strong>Date:</strong>{' '}
                      {new Date(invoiceOrder.created_at).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                      <br />
                      <strong>Payment:</strong> {invoiceOrder.payment_method} (
                      {invoiceOrder.payment_status})
                    </p>
                  </div>
                </div>

                <div className="inv-parties-grid">
                  <div className="inv-party-box">
                    <h4>Billed To (Customer)</h4>
                    <strong>{invoiceOrder.customer_name}</strong>
                    <br />
                    Email: {invoiceOrder.customer_email}
                    {invoiceOrder.customer_phone && (
                      <>
                        <br />
                        Phone: {invoiceOrder.customer_phone}
                      </>
                    )}
                  </div>

                  <div className="inv-party-box">
                    <h4>Shipped To (Delivery Address)</h4>
                    {invoiceOrder.shipping_address ? (
                      <>
                        <strong>{invoiceOrder.shipping_address.full_name}</strong>
                        <br />
                        {invoiceOrder.shipping_address.street_address},{' '}
                        {invoiceOrder.shipping_address.city}
                        <br />
                        {invoiceOrder.shipping_address.state} -{' '}
                        {invoiceOrder.shipping_address.pincode}
                        <br />
                        Phone: {invoiceOrder.shipping_address.phone}
                      </>
                    ) : (
                      <span>Standard Store Pickup / Registered Address</span>
                    )}
                  </div>
                </div>

                <table className="fk-invoice-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Item Description</th>
                      <th>HSN</th>
                      <th>Qty</th>
                      <th>Unit Rate</th>
                      <th>Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceOrder.items.map((item, idx) => {
                      const lineTotal = (
                        parseFloat(item.price_at_purchase) * item.quantity
                      ).toFixed(2);
                      return (
                        <tr key={item.id}>
                          <td>{idx + 1}</td>
                          <td>{item.product_name}</td>
                          <td>8517</td>
                          <td>{item.quantity}</td>
                          <td>₹{item.price_at_purchase}</td>
                          <td>
                            <strong>₹{lineTotal}</strong>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="inv-summary-row">
                  <div className="inv-declaration">
                    <strong>Declaration:</strong>
                    <br />
                    We declare that this invoice shows the actual price of the goods described
                    and that all particulars are true and correct. Goods once sold are covered
                    under standard 7-day ShopEase replacement policy.
                  </div>

                  <div className="fk-invoice-totals">
                    <div className="inv-total-line">
                      <span>Subtotal:</span>
                      <span>₹{subtotal.toFixed(2)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="inv-total-line" style={{ color: '#15803d' }}>
                        <span>Coupon Discount:</span>
                        <span>- ₹{discount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="inv-total-line">
                      <span>Taxable Value:</span>
                      <span>₹{taxableValue.toFixed(2)}</span>
                    </div>
                    <div className="inv-total-line">
                      <span>GST (18% Incl.):</span>
                      <span>₹{gstAmount.toFixed(2)}</span>
                    </div>
                    <div className="inv-total-line">
                      <span>Shipping:</span>
                      <span style={{ color: '#15803d', fontWeight: 600 }}>FREE</span>
                    </div>
                    <div className="inv-grand-total">
                      <span>Grand Total:</span>
                      <span>₹{grandTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div className="inv-sign-footer">
                  <span>Computer-generated invoice • No physical signature required</span>
                  <span>
                    For <strong>ShopEase Retail Pvt. Ltd.</strong> — Authorized Signatory
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default AdminDashboard;