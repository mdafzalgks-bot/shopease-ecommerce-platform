import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to="/">ShopEase</Link>
      </div>
      <div className="nav-links">
        <Link to="/">Products</Link>
        {user ? (
          <>
            <Link to="/wishlist">Wishlist ❤️</Link>
            <Link to="/cart">Cart</Link>
            <Link to="/orders">My Orders</Link>
            {(user.is_staff || user.email === 'admin@gmail.com') && (
              <Link to="/admin-dashboard">Admin</Link>
            )}
            <span className="nav-user">Hi, {user.name}</span>
            <button onClick={handleLogout} className="btn-logout">Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register" className="btn-register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;