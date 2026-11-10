import React, { useState } from 'react';
import { Button, TextInput, TurnstileWidget, IconEye, IconEyeOff, IconUser } from '@/shared/ui';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '@/shared/hooks';

export default function LoginForm({ onSuccess, onSwitchToRegister }) {
  const { login, loading } = useAuth();
  const { showToast } = useToast();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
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
      setFieldErrors({ phone: 'Phone number is required' });
      return;
    }
    if (!password) {
      setFieldErrors({ password: 'Password is required' });
      return;
    }
    if (!turnstileToken && !import.meta.env.DEV) {
      setFieldErrors({ turnstile: 'Please complete the security verification.' });
      return;
    }

    let cleanPhone = phone.trim().replace(/[\s\-\(\)]+/g, '');
    if (cleanPhone.startsWith('09') || cleanPhone.startsWith('07')) {
      cleanPhone = '+251' + cleanPhone.slice(1);
    }

    try {
      const effectiveTurnstile = turnstileToken || (import.meta.env.DEV ? 'dev-turnstile-token' : '');
      await login({ phone: cleanPhone, password, turnstile_token: effectiveTurnstile }, onSuccess);
      showToast('Signed in successfully!', 'success');
    } catch (err) {
      if (err.response?.data?.errors) {
        const backendErrs = {};
        for (const [k, v] of Object.entries(err.response.data.errors)) {
          backendErrs[k] = Array.isArray(v) ? v[0] : v;
        }
        setFieldErrors(backendErrs);
        showToast('Login failed. Please check the entered phone or password.', 'error');
      } else {
        const msg = err.response?.data?.message || 'Invalid credentials or connection error.';
        setGeneralError(msg);
        showToast(msg, 'error');
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Quick Demo Test Accounts Bar */}
      <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <IconUser className="w-3.5 h-3.5 text-slate-400" />
            Quick Demo Accounts
          </span>
          <span className="text-[10px] text-slate-400">1-click fill</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => handleQuickFill('0911223344', 'password123')}
            className="px-2 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 hover:shadow-xs transition text-center"
          >
            Viewer
          </button>
          <button
            type="button"
            onClick={() => handleQuickFill('0922334455', 'password123')}
            className="px-2 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 hover:shadow-xs transition text-center"
          >
            Advertiser
          </button>
          <button
            type="button"
            onClick={() => handleQuickFill('0933445566', 'password123')}
            className="px-2 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 hover:shadow-xs transition text-center"
          >
            Admin
          </button>
        </div>
      </div>

      {generalError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl text-center">
          {generalError}
        </div>
      )}

      {/* Phone Number */}
      <div>
        <label className="text-sm font-medium text-slate-700 block mb-1">
          Registered Phone Number
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-xs font-bold border-r pr-2 my-2 border-slate-200">
            🇪🇹 +251
          </div>
          <input
            type="tel"
            placeholder="0911223344"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={`w-full rounded-xl border pl-20 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
              fieldErrors.phone ? 'border-red-500 bg-red-50/20' : 'border-slate-300 bg-slate-50/50 focus:bg-white'
            }`}
            required
          />
        </div>
        {fieldErrors.phone && (
          <span className="text-xs text-red-500 mt-1 block">{fieldErrors.phone}</span>
        )}
      </div>

      {/* Password with Eye icon toggle */}
      <div className="relative">
        <TextInput
          type={showPassword ? 'text' : 'password'}
          label="Password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          required
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-8 p-1 text-slate-400 hover:text-slate-600 rounded-md transition"
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? (
            <IconEyeOff className="w-4 h-4 text-slate-500" />
          ) : (
            <IconEye className="w-4 h-4 text-slate-400" />
          )}
        </button>
      </div>

      {/* Cloudflare Turnstile Checkbox */}
      <div>
        <TurnstileWidget
          onVerify={(token) => {
            setTurnstileToken(token);
            setFieldErrors((prev) => {
              const updated = { ...prev };
              delete updated.turnstile;
              return updated;
            });
          }}
          onExpire={() => setTurnstileToken('')}
        />
        {fieldErrors.turnstile && (
          <p className="text-xs text-red-500 text-center font-medium mt-1">
            {fieldErrors.turnstile}
          </p>
        )}
      </div>

      <div className="pt-2">
        <Button
          type="submit"
          disabled={loading}
          loading={loading}
          className="w-full py-3 text-base shadow-lg shadow-emerald-600/20"
        >
          {loading ? 'Signing In...' : 'Sign In to Gursha'}
        </Button>
      </div>

      {onSwitchToRegister && (
        <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-500">
          Don't have an account yet?{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="text-emerald-600 font-bold hover:underline ml-1"
          >
            Create an Account
          </button>
        </div>
      )}
    </form>
  );
}
