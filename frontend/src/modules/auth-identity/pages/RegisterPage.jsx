import React from 'react';
import RegisterForm from '../components/RegisterForm';

export default function RegisterPage({ onSuccess, onSwitchToLogin }) {
  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Create an Account</h2>
        <p className="text-sm text-gray-500 mt-1">Start watching verified ads & earning ETB</p>
      </div>
      <RegisterForm 
        onSuccess={onSuccess} 
        onSwitchToLogin={onSwitchToLogin} 
      />
    </div>
  );
}
