import React, { useState } from 'react';
import { Button, TextInput } from '@/shared/ui';
import { useAuth } from '../hooks/useAuth';

export default function RegisterForm({ onSuccess }) {
  const { register, loading, error } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    register({ name, phone, password }, onSuccess);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextInput
        label="Full Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextInput
        label="Phone Number"
        placeholder="+251 9..."
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      <TextInput
        type="password"
        label="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      <Button type="submit" disabled={loading}>
        {loading ? 'Registering...' : 'Create Account'}
      </Button>
    </form>
  );
}
