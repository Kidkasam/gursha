import React from 'react';
import { useTranslation } from '@/shared/i18n';
import LoginForm from '../components/LoginForm';

export default function LoginPage({ onSuccess, onSwitchToRegister }) {
  const { t } = useTranslation();

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-black text-white tracking-tight">{t('auth.loginTitle')}</h2>
        <p className="text-xs text-slate-400 mt-1">{t('auth.loginSubtitle')}</p>
      </div>
      <LoginForm 
        onSuccess={onSuccess} 
        onSwitchToRegister={onSwitchToRegister} 
      />
    </div>
  );
}
