import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, requiredRole }) => {
  const { token, role } = useAuth();

  if (!token) {
    // Redirect unauthenticated users to Login page (/)
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    // Redirect authenticated but unauthorized users (e.g., non-admins trying to access admin panel)
    return <Navigate to="/classes" replace />;
  }

  return children;
};

export default ProtectedRoute;
