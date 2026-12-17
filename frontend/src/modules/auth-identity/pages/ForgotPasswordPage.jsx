import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  TextInput,
  TurnstileWidget,
  SuccessCheck,
  IconShieldCheck,
} from '@/shared/ui';
import { isTurnstileRequired } from '@/shared/ui/TurnstileWidget';
import { forgotPasswordApi } from '../api/authApi';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const { t } = useTranslation();

  const [email, setEmail] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentResult, setSentResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setFieldErrors({ email: t('auth.emailRequiredErr') });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFieldErrors({ email: t('auth.invalidEmailErr') });
      return;
    }
    if (isTurnstileRequired() && !turnstileToken) {
      setFieldErrors({ turnstile: t('auth.turnstileErr') });
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPasswordApi({
        email: cleanEmail,
        turnstile_token: turnstileToken,
      });
      setSentResult({
        email: cleanEmail,
        devResetUrl: res?.dev_reset_url || null,
      });
      showToast(t('auth.forgotSentTitle'), 'success');
    } catch (err) {
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      if (err.response?.data?.errors) {
        const errs = {};
        for (const [k, v] of Object.entries(err.response.data.errors)) {
          const mappedKey = k === 'turnstile_token' ? 'turnstile' : k;
          errs[mappedKey] = Array.isArray(v) ? v[0] : v;
        }
        setFieldErrors(errs);
      } else {
        const msg = err.response?.data?.message || t('auth.invalidCredsErr');
        setGeneralError(msg);
        showToast(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  if (sentResult) {
    return (
      <div className="space-y-5 text-center py-2">
        <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center mx-auto shadow-[0_0_28px_rgba(16,185,129,0.35)]">
          <SuccessCheck active={true} className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-black text-white tracking-tight">
            {t('auth.forgotSentTitle')}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            {t('auth.forgotSentDesc', { email: sentResult.email })}
          </p>
        </div>

        {sentResult.devResetUrl && (
          <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-left space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
              <IconShieldCheck className="w-3.5 h-3.5" />
              {t('auth.devResetNotice')}
            </span>
            <Link
              to={sentResult.devResetUrl.replace(/^https?:\/\/[^/]+/, '')}
              className="block w-full text-center px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition"
            >
              {t('auth.devOpenResetBtn')}
            </Link>
          </div>
        )}

        <div className="pt-2 border-t border-slate-800">
          <Link
            to="/login"
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
          >
            {t('auth.backToSignIn')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-black text-white tracking-tight">
          {t('auth.forgotTitle')}
        </h2>
        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
          {t('auth.forgotSubtitle')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {generalError && (
          <div className="p-3 bg-red-950/60 border border-red-800 text-red-400 text-xs rounded-xl text-center">
            {generalError}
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

        <Button
          type="submit"
          disabled={loading}
          loading={loading}
          className="w-full py-3 text-sm font-bold shadow-lg shadow-emerald-600/20"
        >
          {loading ? t('auth.sendingResetLink') : t('auth.sendResetLinkBtn')}
        </Button>

        <div className="pt-2 border-t border-slate-800 text-center">
          <Link
            to="/login"
            className="text-xs font-semibold text-emerald-400 hover:underline"
          >
            {t('auth.backToSignIn')}
          </Link>
        </div>
      </form>
    </div>
  );
}
