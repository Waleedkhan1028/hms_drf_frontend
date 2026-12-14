/**
 * AuthContext.jsx
 *
 * Provides the entire app with:
 *   - user       : currently logged-in user object  { id, username, role, email }
 *   - login()    : accepts { username, password }, stores tokens, sets user
 *   - logout()   : clears tokens and user
 *   - loading    : true while checking stored token on first load
 *
 * Wrap your app in <AuthProvider> then use the hook:
 *   const { user, login, logout } = useAuth();
 */

import { createContext, useContext, useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';

// The context object
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load, try to restore the user from localStorage
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  // Login: calls the DRF JWT endpoint, stores tokens + user info
  async function login(username, password) {
    const response = await fetch(`${API_BASE_URL}/accounts/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || 'Login failed');
    }

    const { access, refresh } = await response.json();

    // Store tokens
    localStorage.setItem('access', access);
    localStorage.setItem('refresh', refresh);

    // Fetch current user profile
    const profileRes = await fetch(`${API_BASE_URL}/accounts/users/me/`, {
      headers: { Authorization: `Bearer ${access}` },
    });
    const profile = await profileRes.json();

    localStorage.setItem('user', JSON.stringify(profile));
    setUser(profile);
  }

  // Logout: clear everything
  function logout() {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    localStorage.removeItem('user');
    setUser(null);
  }

  const value = { user, login, logout, loading };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook — call this in any component
export function useAuth() {
  return useContext(AuthContext);
}
