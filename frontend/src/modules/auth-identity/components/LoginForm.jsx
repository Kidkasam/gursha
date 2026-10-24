import React, { useState } from 'react';
import { Button, TextInput } from '@/shared/ui';
import { useAuth } from '../hooks/useAuth';

export default function LoginForm({ onSuccess }) {
  const { login, loading, error } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    login({ phone, password }, onSuccess);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextInput
        label="Phone Number"
        placeholder="+251 9..."
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      <TextInput
        type="password"
        label="Password"
        placeholder="••••••••"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      <Button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Sign In'}
      </Button>
    </form>
  );
}
