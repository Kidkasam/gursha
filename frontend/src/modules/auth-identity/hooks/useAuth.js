import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  loginApi,
  registerApi,
  sendOtpApi,
  verifyOtpApi,
  logoutApi,
  getMeApi,
} from '../api/authApi';
import { generateDeviceFingerprint } from './useDeviceFingerprint';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    return typeof window !== 'undefined' ? localStorage.getItem('gursha_token') : null;
  });

  const [user, setUser] = useState(() => {
    try {
      const savedToken = typeof window !== 'undefined' ? localStorage.getItem('gursha_token') : null;
      const savedUser = typeof window !== 'undefined' ? localStorage.getItem('gursha_user') : null;
      if (!savedToken || !savedUser) return null;
      return JSON.parse(savedUser);
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState(null);

  const saveSession = useCallback((authToken, userData) => {
    setIsLoggingOut(false);
    if (authToken) {
      localStorage.setItem('gursha_token', authToken);
      setToken(authToken);
    }
    if (userData) {
      localStorage.setItem('gursha_user', JSON.stringify(userData));
      setUser(userData);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = typeof window !== 'undefined' ? localStorage.getItem('gursha_token') : null;
    if (!activeToken) return null;

    try {
      const res = await getMeApi();
      const freshUser = res?.data || res;
      if (freshUser && freshUser.id) {
        localStorage.setItem('gursha_user', JSON.stringify(freshUser));
        setUser(freshUser);
      }
      return freshUser;
    } catch (err) {
      if (err?.response?.status === 401) {
        localStorage.removeItem('gursha_token');
        localStorage.removeItem('gursha_user');
        setToken(null);
        setUser(null);
      }
      return null;
    }
  }, []);

  // Ensure deterministic hardware fingerprint and sync server user state on boot
  useEffect(() => {
    if (typeof window !== 'undefined') {
      generateDeviceFingerprint();
    }
    if (token) {
      refreshUser();
    }
  }, [token, refreshUser]);

  const register = async (payload, onSuccess) => {
    setLoading(true);
    setError(null);
    try {
      const data = await registerApi(payload);
      saveSession(data.token, data.data);
      onSuccess?.(data);
      return data;
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Registration failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials, onSuccess) => {
    setLoading(true);
    setError(null);
    try {
      const data = await loginApi(credentials);
      saveSession(data.token, data.data);
      onSuccess?.(data);
      return data;
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async ({ phone, code }, onSuccess) => {
    setLoading(true);
    setError(null);
    try {
      const data = await verifyOtpApi({ phone, code });
      const refreshed = await refreshUser();
      if (!refreshed && user) {
        const updated = { ...user, phone_verified: true };
        saveSession(null, updated);
      }
      onSuccess?.(data);
      return data;
    } catch (err) {
      const message = err.response?.data?.message || 'Invalid or expired OTP';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async (onSuccess) => {
    setIsLoggingOut(true);
    const currentToken = localStorage.getItem('gursha_token');
    if (currentToken) {
      try {
        await logoutApi(currentToken);
      } catch {
        // ignore network errors or already-revoked tokens
      }
    }

    localStorage.removeItem('gursha_token');
    localStorage.removeItem('gursha_user');
    setToken(null);
    setUser(null);
    onSuccess?.();
  };

  const value = {
    user,
    token,
    isAuthenticated: !!user && !!token,
    isLoggingOut,
    loading,
    error,
    login,
    register,
    verifyOtp,
    sendOtpApi,
    refreshUser,
    logout,
    setUser,
    setToken,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('gursha_token') : null;
    let user = null;
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('gursha_user') : null;
      if (token && saved) user = JSON.parse(saved);
    } catch {}
    return {
      user,
      token,
      isAuthenticated: !!user && !!token,
      isLoggingOut: false,
      loading: false,
      error: null,
      login: async () => {},
      register: async () => {},
      verifyOtp: async () => {},
      sendOtpApi: async () => {},
      refreshUser: async () => null,
      logout: async () => {},
      setUser: () => {},
      setToken: () => {},
    };
  }
  return context;
}
