import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  loginApi,
  registerApi,
  sendOtpApi,
  verifyOtpApi,
  logoutApi,
  getMeApi,
} from '../api/authApi';
import { setAuthToken } from '@/shared/utils';
import { generateDeviceFingerprint } from './useDeviceFingerprint';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = typeof window !== 'undefined' ? localStorage.getItem('gursha_user') : null;
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState(null);

  const saveSession = useCallback((authToken, userData) => {
    setIsLoggingOut(false);
    // Only keep fallback token in JS memory (never localStorage); SPA uses HttpOnly Sanctum cookies
    setAuthToken(authToken || null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('gursha_token');
    }
    if (userData) {
      localStorage.setItem('gursha_user', JSON.stringify(userData));
      setUser(userData);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const savedUser = typeof window !== 'undefined' ? localStorage.getItem('gursha_user') : null;
    if (!savedUser) return null;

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
        setAuthToken(null);
        localStorage.removeItem('gursha_token');
        localStorage.removeItem('gursha_user');
        setUser(null);
      }
      return null;
    }
  }, []);

  // Ensure deterministic hardware fingerprint and sync server cookie session on boot
  useEffect(() => {
    if (typeof window !== 'undefined') {
      generateDeviceFingerprint();
      localStorage.removeItem('gursha_token');
    }
    refreshUser();
  }, [refreshUser]);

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
      const verifiedUser = refreshed || (user ? { ...user, phone_verified: true } : null);
      if (!refreshed && verifiedUser) {
        saveSession(null, verifiedUser);
      }
      const enriched = { ...data, data: verifiedUser };
      onSuccess?.(enriched);
      return enriched;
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
    try {
      await logoutApi();
    } catch {
      // ignore network errors or already-expired cookie sessions
    }

    setAuthToken(null);
    localStorage.removeItem('gursha_token');
    localStorage.removeItem('gursha_user');
    setUser(null);
    onSuccess?.();
  };

  const value = {
    user,
    token: null,
    isAuthenticated: !!user,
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
    setToken: setAuthToken,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    let user = null;
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('gursha_user') : null;
      if (saved) user = JSON.parse(saved);
    } catch {
      // ignore invalid JSON in localStorage
    }
    return {
      user,
      token: null,
      isAuthenticated: !!user,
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
