import { useState } from 'react';
import { 
  loginApi, 
  registerApi, 
  sendOtpApi, 
  verifyOtpApi, 
  logoutApi,
  getMeApi
} from '../api/authApi';

export function useAuth() {
  const [token, setToken] = useState(() => {
    return typeof window !== 'undefined' ? localStorage.getItem('gursha_token') : null;
  });

  const [user, setUser] = useState(() => {
    try {
      const savedToken = typeof window !== 'undefined' ? localStorage.getItem('gursha_token') : null;
      const savedUser = typeof window !== 'undefined' ? localStorage.getItem('gursha_user') : null;
      // Only consider authenticated if BOTH user and token exist
      if (!savedToken || !savedUser) return null;
      return JSON.parse(savedUser);
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const saveSession = (authToken, userData) => {
    if (authToken) {
      localStorage.setItem('gursha_token', authToken);
      setToken(authToken);
    }
    if (userData) {
      localStorage.setItem('gursha_user', JSON.stringify(userData));
      setUser(userData);
    }
  };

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
      const message = err.response?.data?.message || err.message || 'Login failed';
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
      if (user) {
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
    try {
      await logoutApi();
    } catch {
      // ignore
    } finally {
      localStorage.removeItem('gursha_token');
      localStorage.removeItem('gursha_user');
      setToken(null);
      setUser(null);
      onSuccess?.();
    }
  };

  return {
    user,
    token,
    isAuthenticated: !!user && !!token,
    loading,
    error,
    login,
    register,
    verifyOtp,
    sendOtpApi,
    logout,
  };
}
