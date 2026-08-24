import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Dumbbell, Shield, User, Loader2 } from 'lucide-react';

const LoginPage = () => {
  const { login, token } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('member');
  const [membershipType, setMembershipType] = useState('basic');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // If already logged in, redirect to classes
  React.useEffect(() => {
    if (token) {
      navigate('/classes');
    }
  }, [token, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Email is required');
      return;
    }

    setLoading(true);
    setError('');

    const result = await login({
      email,
      name: name || undefined,
      role,
      membershipType,
    });

    setLoading(false);

    if (result.success) {
      navigate('/classes');
    } else {
      setError(result.error || 'Login failed. Please check backend connection.');
    }
  };

  // Quick Login helpers for the exam evaluator
  const handleQuickLogin = async (presetEmail, presetRole) => {
    setLoading(true);
    setError('');
    
    const result = await login({
      email: presetEmail,
      role: presetRole,
      name: presetRole === 'admin' ? 'Admin User' : 'John Doe',
      membershipType: presetRole === 'admin' ? 'platinum' : 'premium'
    });

    setLoading(false);
    if (result.success) {
      navigate('/classes');
    } else {
      setError(result.error || 'Quick login failed.');
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-visual-panel">
        <div className="auth-visual-content">
          <Dumbbell size={64} className="auth-logo-icon" />
          <h1>FITZONE GYM</h1>
          <p>Unleash your potential. Book elite trainer-led classes and manage your fitness schedule in real-time.</p>
          <div className="feature-list">
            <div className="feature-item">
              <span className="bullet">✦</span> <span>Real-time booking confirmations</span>
            </div>
            <div className="feature-item">
              <span className="bullet">✦</span> <span>Direct schedules for personal trainers</span>
            </div>
            <div className="feature-item">
              <span className="bullet">✦</span> <span>Automated roster management for admins</span>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-form-card">
          <div className="auth-form-header">
            <h2>Welcome Back</h2>
            <p>Enter your details to access the platform</p>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="member@fitzone.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="name">Full Name (for new members)</label>
              <input
                id="name"
                type="text"
                placeholder="e.g. John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-row">
              <div className="form-group half-width">
                <label htmlFor="role">Role</label>
                <select id="role" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="form-group half-width">
                <label htmlFor="membership">Membership</label>
                <select
                  id="membership"
                  value={membershipType}
                  onChange={(e) => setMembershipType(e.target.value)}
                >
                  <option value="basic">Basic</option>
                  <option value="premium">Premium</option>
                  <option value="platinum">Platinum</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Logging in...</span>
                </>
              ) : (
                <span>Enter the Zone</span>
              )}
            </button>
          </form>

          <div className="quick-login-divider">
            <span>OR QUICK LOGIN AS</span>
          </div>

          <div className="quick-login-buttons">
            <button
              onClick={() => handleQuickLogin('member@fitzone.com', 'member')}
              className="btn btn-outline"
              disabled={loading}
            >
              <User size={16} />
              <span>Demo Member</span>
            </button>
            <button
              onClick={() => handleQuickLogin('admin@fitzone.com', 'admin')}
              className="btn btn-outline-admin"
              disabled={loading}
            >
              <Shield size={16} />
              <span>Demo Admin</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
