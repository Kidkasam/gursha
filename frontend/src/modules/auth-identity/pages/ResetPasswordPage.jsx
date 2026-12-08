import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Button,
  TextInput,
  SuccessCheck,
  IconEye,
  IconEyeOff,
} from '@/shared/ui';
import { resetPasswordApi } from '../api/authApi';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { t } = useTranslation();

  const token = searchParams.get('token') || '';
  const [email, setEmail] = useState(() => searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');

    if (!token) {
      setGeneralError(t('auth.missingTokenErr'));
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const errs = {};
    if (!cleanEmail) errs.email = t('auth.emailRequiredErr');
    if (password.length < 8) errs.password = t('auth.passwordMin8Err');
    if (password !== passwordConfirmation) errs.password_confirmation = t('auth.passwordMismatchErr');

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      await resetPasswordApi({
        token,
        email: cleanEmail,
        password,
        password_confirmation: passwordConfirmation,
      });
      setCompleted(true);
      showToast(t('auth.resetSuccessToast'), 'success');
    } catch (err) {
      if (err.response?.data?.errors) {
        const errsMap = {};
        for (const [k, v] of Object.entries(err.response.data.errors)) {
          errsMap[k] = Array.isArray(v) ? v[0] : v;
        }
        setFieldErrors(errsMap);
      } else {
        const msg = err.response?.data?.message || t('auth.missingTokenErr');
        setGeneralError(msg);
        showToast(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  if (completed) {
    return (
      <div className="space-y-5 text-center py-2">
        <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center mx-auto shadow-[0_0_28px_rgba(16,185,129,0.35)]">
          <SuccessCheck active={true} className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-black text-white tracking-tight">
            {t('auth.resetSuccessTitle')}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            {t('auth.resetSuccessDesc')}
          </p>
        </div>

        <Button
          type="button"
          onClick={() => navigate('/login', { replace: true })}
          className="w-full py-3 text-sm font-bold shadow-lg shadow-emerald-600/20"
        >
          {t('common.signIn')} →
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-black text-white tracking-tight">
          {t('auth.resetTitle')}
        </h2>
        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
          {t('auth.resetSubtitle')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {(generalError || !token) && (
          <div className="p-3 bg-red-950/60 border border-red-800 text-red-400 text-xs rounded-xl text-center">
            {generalError || t('auth.missingTokenErr')}
          </div>
        )}

        <TextInput
          type="email"
          label={t('auth.emailLabel')}
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          required
        />

        <div className="relative">
          <TextInput
            type={showPassword ? 'text' : 'password'}
            label={t('auth.newPasswordLabel')}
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

        <TextInput
          type={showPassword ? 'text' : 'password'}
          label={t('auth.confirmNewPasswordLabel')}
          placeholder="••••••••"
          value={passwordConfirmation}
          onChange={(e) => setPasswordConfirmation(e.target.value)}
          error={fieldErrors.password_confirmation}
          required
        />

        <Button
          type="submit"
          disabled={loading || !token}
          loading={loading}
          className="w-full py-3 text-sm font-bold shadow-lg shadow-emerald-600/20"
        >
          {loading ? t('auth.resettingPassword') : t('auth.resetPasswordBtn')}
        </Button>

        <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
          <Link to="/forgot-password" className="text-slate-400 hover:text-white transition">
            {t('auth.sendResetLinkBtn')}
          </Link>
          <Link to="/login" className="font-semibold text-emerald-400 hover:underline">
            {t('auth.backToSignIn')}
          </Link>
        </div>
      </form>
    </div>
  );
}
