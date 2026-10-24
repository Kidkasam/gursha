import { useState } from 'react';
import { loginApi, registerApi } from '../api/authApi';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const login = async (credentials, onSuccess) => {
    setLoading(true);
    setError(null);
    try {
      const data = await loginApi(credentials);
      setUser(data.user);
      onSuccess?.(data);
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload, onSuccess) => {
    setLoading(true);
    setError(null);
    try {
      const data = await registerApi(payload);
      setUser(data.user);
      onSuccess?.(data);
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return { user, loading, error, login, register };
}
