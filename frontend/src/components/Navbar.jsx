import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Dumbbell, LogOut, Calendar, User, LayoutDashboard, Shield } from 'lucide-react';

const Navbar = () => {
  const { token, member, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <Dumbbell className="logo-icon" />
          <span>FITZONE</span>
        </Link>

        <div className="navbar-links">
          {!token ? (
            <Link to="/" className="nav-link">Login</Link>
          ) : (
            <>
              <Link to="/classes" className="nav-link">
                <Calendar size={18} />
                <span>Classes</span>
              </Link>
              <Link to="/my-bookings" className="nav-link">
                <User size={18} />
                <span>My Bookings</span>
              </Link>
              {role === 'admin' && (
                <Link to="/admin" className="nav-link admin-nav-link">
                  <Shield size={18} />
                  <span>Admin Panel</span>
                </Link>
              )}
            </>
          )}
        </div>

        {token && member && (
          <div className="navbar-profile">
            <div className="profile-details">
              <span className="profile-name">{member.name}</span>
              <span className="profile-badge">{member.membershipType.toUpperCase()}</span>
            </div>
            <button onClick={handleLogout} className="logout-btn" title="Logout">
              <LogOut size={18} />
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
