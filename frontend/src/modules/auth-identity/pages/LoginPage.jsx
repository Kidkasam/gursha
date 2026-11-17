import React from 'react';
import LoginForm from '../components/LoginForm';

export default function LoginPage({ onSuccess, onSwitchToRegister }) {
  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-black text-white tracking-tight">Welcome Back</h2>
        <p className="text-xs text-slate-400 mt-1">Sign in to your Gursha reward account</p>
      </div>
      <LoginForm 
        onSuccess={onSuccess} 
        onSwitchToRegister={onSwitchToRegister} 
      />
    </div>
  );
}
