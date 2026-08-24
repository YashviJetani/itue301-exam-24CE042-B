import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('fitzone_token') || null);
  const [member, setMember] = useState(() => {
    const savedMember = localStorage.getItem('fitzone_member');
    return savedMember ? JSON.parse(savedMember) : null;
  });
  const [role, setRole] = useState(() => localStorage.getItem('fitzone_role') || null);

  const login = async (loginData) => {
    try {
      const response = await fetch('http://localhost:5000/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      setToken(data.token);
      setMember(data.member);
      setRole(data.member.role);

      localStorage.setItem('fitzone_token', data.token);
      localStorage.setItem('fitzone_member', JSON.stringify(data.member));
      localStorage.setItem('fitzone_role', data.member.role);

      return { success: true };
    } catch (error) {
      console.error('Login error:', error.message);
      return { success: false, error: error.message };
    }
  };

  const logout = () => {
    setToken(null);
    setMember(null);
    setRole(null);
    localStorage.removeItem('fitzone_token');
    localStorage.removeItem('fitzone_member');
    localStorage.removeItem('fitzone_role');
  };

  // Setup bearer header for requests
  const getAuthHeader = () => {
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  };

  return (
    <AuthContext.Provider value={{ token, member, role, login, logout, getAuthHeader }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
