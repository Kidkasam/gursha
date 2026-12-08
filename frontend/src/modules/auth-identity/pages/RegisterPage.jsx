import React from 'react';
import { useTranslation } from '@/shared/i18n';
import RegisterForm from '../components/RegisterForm';

export default function RegisterPage({ onSuccess, onSwitchToLogin }) {
  const { t } = useTranslation();

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-black text-white tracking-tight">{t('auth.registerTitle')}</h2>
        <p className="text-xs text-slate-400 mt-1">{t('auth.registerSubtitle')}</p>
      </div>
      <RegisterForm 
        onSuccess={onSuccess} 
        onSwitchToLogin={onSwitchToLogin} 
      />
    </div>
  );
}
