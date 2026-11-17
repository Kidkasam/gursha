import React from 'react';
import RegisterForm from '../components/RegisterForm';

export default function RegisterPage({ onSuccess, onSwitchToLogin }) {
  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-black text-white tracking-tight">Create an Account</h2>
        <p className="text-xs text-slate-400 mt-1">Start watching verified ads & earning ETB</p>
      </div>
      <RegisterForm 
        onSuccess={onSuccess} 
        onSwitchToLogin={onSwitchToLogin} 
      />
    </div>
  );
}
