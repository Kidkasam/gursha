import React, { useState } from 'react';
import { Button, IconShieldCheck, IconAlertCircle } from '@/shared/ui';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import PhoneOtpInput from './PhoneOtpInput';
import TelegramVerifyPanel from './TelegramVerifyPanel';

/**
 * Reusable inline 6-digit Ethiopian phone OTP verification panel.
 * Handles initial OTP dispatch, 60s resend cooldown, and server verification sync.
 */
export default function PhoneVerificationPanel({
  phone,
  title,
  description,
  onVerified,
  compact = false,
}) {
  const { sendOtpApi, verifyOtp, refreshUser, loading } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();

  const resolvedTitle = title || t('auth.verifyPhoneTitle');
  const resolvedDesc = description || t('auth.verifyPhoneDesc');

  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSendOtp = async () => {
    if (!phone) {
      setErrorMsg(t('auth.noPhoneOnAccountErr'));
      return;
    }
    setSending(true);
    setErrorMsg('');
    try {
      const res = await sendOtpApi(phone);
      if (res?.dev_otp) {
        setDevOtp(res.dev_otp);
      }
      setOtpSent(true);
      showToast(t('auth.otpSentToToast', { phone }), 'info');
    } catch (err) {
      const msg = err?.response?.data?.message || t('auth.otpDispatchErr');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleVerifyCode = async (code) => {
    setErrorMsg('');
    try {
      await verifyOtp({ phone, code });
      await refreshUser?.();
      showToast(t('auth.phoneUnlockedToast'), 'success');
      onVerified?.();
    } catch (err) {
      const msg = err?.response?.data?.message || t('auth.otpInvalidErr');
      setErrorMsg(msg);
      showToast(msg, 'error');
    }
  };

  return (
    <div
      className={`rounded-xl border border-amber-500/25 bg-[#111113] ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      } space-y-4`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 flex items-center justify-center shrink-0">
          <IconShieldCheck className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-sm sm:text-base font-bold text-white tracking-tight">
              {resolvedTitle}
            </h3>
            <span className="text-zinc-600">/</span>
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300">
              {t('auth.actionRequired')}
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
            {resolvedDesc}{' '}
            {phone && (
              <span className="font-mono text-zinc-200 font-semibold">({phone})</span>
            )}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <IconAlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <TelegramVerifyPanel
        phone={phone}
        compact={compact}
        onVerified={onVerified}
      />

      <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
        <div className="h-px bg-white/[0.07] flex-1" />
        <span>{t('auth.telegramOrSmsCode')}</span>
        <div className="h-px bg-white/[0.07] flex-1" />
      </div>

      {!otpSent ? (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-[11px] font-mono text-zinc-500">
            {t('auth.otpExpires')}
          </span>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={sending}
            disabled={sending || !phone}
            onClick={handleSendOtp}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg"
          >
            {sending ? t('auth.sendingOtp') : t('auth.sendOtpBtn')}
          </Button>
        </div>
      ) : (
        <div className="pt-2 border-t border-white/[0.07]">
          <PhoneOtpInput
            onVerify={handleVerifyCode}
            onResend={handleSendOtp}
            devOtp={devOtp}
            loading={loading}
            submitLabel={t('auth.verifyAndContinue')}
          />
        </div>
      )}
    </div>
  );
}
