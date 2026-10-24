import React from 'react';
import LoginForm from '../components/LoginForm';

export default function LoginPage({ onSuccess, onSwitchToRegister }) {
  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
        <p className="text-sm text-gray-500 mt-1">Sign in to your Gursha account</p>
      </div>
      <LoginForm 
        onSuccess={onSuccess} 
        onSwitchToRegister={onSwitchToRegister} 
      />
    </div>
  );
}
