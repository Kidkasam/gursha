import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, TextInput, TurnstileWidget, IconEye, IconEyeOff, IconUser } from '@/shared/ui';
import { isTurnstileRequired } from '@/shared/ui/TurnstileWidget';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';

export default function LoginForm({ onSuccess, onSwitchToRegister }) {
  const { login, loading } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');

  const handleQuickFill = (rolePhone, rolePass) => {
    setPhone(rolePhone);
    setPassword(rolePass);
    setFieldErrors({});
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');

    if (!phone.trim()) {
      setFieldErrors({ phone: t('auth.phoneRequiredErr') });
      return;
    }
    if (!password) {
      setFieldErrors({ password: t('auth.passwordRequiredErr') });
      return;
    }
    if (isTurnstileRequired() && !turnstileToken) {
      setFieldErrors({ turnstile: t('auth.turnstileErr') });
      return;
    }

    let cleanPhone = phone.trim().replace(/[\s()-]+/g, '');
    if (cleanPhone.startsWith('09') || cleanPhone.startsWith('07')) {
      cleanPhone = '+251' + cleanPhone.slice(1);
    }

    try {
      await login({ phone: cleanPhone, password, turnstile_token: turnstileToken }, onSuccess);
      showToast(t('auth.signedInToast'), 'success');
    } catch (err) {
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      if (err.response?.data?.errors) {
        const backendErrs = {};
        for (const [k, v] of Object.entries(err.response.data.errors)) {
          const mappedKey = k === 'turnstile_token' ? 'turnstile' : k;
          backendErrs[mappedKey] = Array.isArray(v) ? v[0] : v;
        }
        setFieldErrors(backendErrs);
        showToast(t('auth.loginFailedToast'), 'error');
      } else {
        const msg = err.response?.data?.message || t('auth.invalidCredsErr');
        setGeneralError(msg);
        showToast(msg, 'error');
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Quick Demo Test Accounts Bar */}
      <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <IconUser className="w-3.5 h-3.5 text-slate-400" />
            {t('auth.quickDemoTitle')}
          </span>
          <span className="text-[10px] text-slate-500">{t('auth.oneClickFill')}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => handleQuickFill('0911223344', 'password123')}
            className="px-2 py-1.5 text-xs font-medium rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500 hover:text-emerald-400 text-slate-300 transition text-center"
          >
            {t('auth.demoViewer')}
          </button>
          <button
            type="button"
            onClick={() => handleQuickFill('0922334455', 'password123')}
            className="px-2 py-1.5 text-xs font-medium rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500 hover:text-emerald-400 text-slate-300 transition text-center"
          >
            {t('auth.demoAdvertiser')}
          </button>
          <button
            type="button"
            onClick={() => handleQuickFill('0933445566', 'password123')}
            className="px-2 py-1.5 text-xs font-medium rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500 hover:text-emerald-400 text-slate-300 transition text-center"
          >
            {t('auth.demoAdmin')}
          </button>
        </div>
      </div>

      {generalError && (
        <div className="p-3 bg-red-950/60 border border-red-800 text-red-400 text-xs rounded-xl text-center">
          {generalError}
        </div>
      )}

      {/* Phone Number */}
      <div>
        <label className="text-xs font-semibold text-slate-300 block mb-1 uppercase tracking-wider">
          {t('auth.registeredPhone')}
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-xs font-bold border-r pr-2 my-2 border-slate-800 font-mono">
            ET +251
          </div>
          <input
            type="tel"
            placeholder="0911223344"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={`w-full rounded-xl border pl-20 pr-3 py-2.5 text-sm bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all ${
              fieldErrors.phone ? 'border-red-500' : 'border-slate-800 focus:border-emerald-500'
            }`}
            required
          />
        </div>
        {fieldErrors.phone && (
          <span className="text-xs text-red-400 mt-1 block">{fieldErrors.phone}</span>
        )}
      </div>

      {/* Password with Eye icon toggle & Forgot Password Link */}
      <div className="space-y-1">
        <div className="relative">
          <TextInput
            type={showPassword ? 'text' : 'password'}
            label={t('auth.password')}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-8 p-1 text-slate-500 hover:text-slate-300 rounded-md transition"
            aria-label={showPassword ? t('auth.hidePasswordAria') : t('auth.showPasswordAria')}
          >
            {showPassword ? (
              <IconEyeOff className="w-4 h-4 text-slate-400" />
            ) : (
              <IconEye className="w-4 h-4 text-slate-500" />
            )}
          </button>
        </div>
        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 transition"
          >
            {t('auth.forgotPasswordLink')}
          </Link>
        </div>
      </div>

      {/* Cloudflare Turnstile Checkbox */}
      <div>
        <TurnstileWidget
          resetKey={turnstileResetKey}
          onVerify={(token) => {
            setTurnstileToken(token);
            setFieldErrors((prev) => {
              const updated = { ...prev };
              delete updated.turnstile;
              return updated;
            });
          }}
          onExpire={() => setTurnstileToken('')}
          onError={() => {
            setTurnstileToken('');
            setFieldErrors((prev) => ({ ...prev, turnstile: t('auth.turnstileErr') }));
          }}
        />
        {fieldErrors.turnstile && (
          <p className="text-xs text-red-400 text-center font-medium mt-1">
            {fieldErrors.turnstile}
          </p>
        )}
      </div>

      <div className="pt-2">
        <Button
          type="submit"
          disabled={loading}
          loading={loading}
          className="w-full py-3 text-sm font-bold shadow-lg shadow-emerald-600/20"
        >
          {loading ? t('auth.signingIn') : t('auth.signInGurshaBtn')}
        </Button>
      </div>

      {onSwitchToRegister && (
        <div className="pt-2 border-t border-slate-800 text-center text-xs text-slate-400">
          {t('auth.dontHaveAccount')}{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="text-emerald-400 font-bold hover:underline ml-1"
          >
            {t('auth.createAnAccount')}
          </button>
        </div>
      )}
    </form>
  );
}
