import React, { useEffect, useRef, useState } from 'react';
import { Button, IconAlertCircle, IconCheck } from '@/shared/ui';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import { getTelegramVerifyStatusApi, startTelegramVerifyApi } from '../api/authApi';

function TelegramPaperPlaneIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M22 2L11 13" />
      <path d="M22 2L15 22L11 13L2 9L22 2Z" />
    </svg>
  );
}

/**
 * Initiates zero-cost phone verification via @gursha_verify_bot and polls until
 * the user taps "Share My Phone Number" inside Telegram.
 */
export default function TelegramVerifyPanel({ phone, onVerified, compact = false }) {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();

  const [starting, setStarting] = useState(false);
  const [sessionToken, setSessionToken] = useState('');
  const [deepLink, setDeepLink] = useState('');
  const [botUsername, setBotUsername] = useState('gursha_verify_bot');
  const [status, setStatus] = useState('idle'); // 'idle' | 'waiting' | 'verified' | 'error' | 'expired'
  const [errorMsg, setErrorMsg] = useState('');
  const completedRef = useRef(false);

  useEffect(() => {
    if (status !== 'waiting' || !sessionToken) {
      return undefined;
    }

    let cancelled = false;
    const poll = async () => {
      try {
        const res = await getTelegramVerifyStatusApi(sessionToken);
        if (cancelled || completedRef.current) return;

        if (res?.status === 'verified' || res?.phone_verified) {
          completedRef.current = true;
          setStatus('verified');
          await refreshUser?.();
          showToast(t('auth.telegramVerifiedToast'), 'success');
          onVerified?.();
        } else if (res?.status === 'error' || res?.status === 'expired') {
          setStatus(res.status);
          setErrorMsg(res?.message || t('auth.telegramExpiredErr'));
        }
      } catch {
        // Keep polling transiently across short network hiccups until timeout or explicit failure
      }
    };

    const timer = window.setInterval(poll, 2500);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [status, sessionToken, refreshUser, showToast, onVerified, t]);

  const handleStart = async () => {
    if (!phone) {
      setErrorMsg(t('auth.noPhoneOnAccountErr'));
      return;
    }

    completedRef.current = false;
    setStarting(true);
    setErrorMsg('');

    try {
      const data = await startTelegramVerifyApi(phone);
      setSessionToken(data.token);
      setDeepLink(data.deep_link);
      if (data.bot_username) setBotUsername(data.bot_username);
      setStatus('waiting');
      window.open(data.deep_link, '_blank', 'noopener,noreferrer');
    } catch (err) {
      const msg = err?.response?.data?.message || t('auth.telegramUnavailableErr');
      setStatus('error');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setStarting(false);
    }
  };

  if (status === 'verified') {
    return (
      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5">
        <span className="w-5 h-5 rounded-md bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
          <IconCheck className="w-3.5 h-3.5 stroke-[2.5]" />
        </span>
        <span className="font-semibold">{t('auth.telegramVerifiedToast')}</span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-sky-500/25 bg-sky-500/[0.04] ${
        compact ? 'p-3.5' : 'p-4'
      } space-y-3`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white">{t('auth.telegramVerifyTitle')}</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono uppercase tracking-wider text-emerald-300">
              {t('auth.telegramFreeBadge')}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
            {t('auth.telegramVerifyDesc', { bot: `@${botUsername}` })}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <IconAlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {status === 'waiting' && deepLink ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-lg px-3 py-2">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse shrink-0" />
              {t('auth.telegramWaiting')}
            </span>
            <button
              type="button"
              onClick={handleStart}
              className="text-[11px] font-semibold text-zinc-300 hover:text-white underline shrink-0"
            >
              {t('auth.telegramRetryBtn')}
            </button>
          </div>

          <a
            href={deepLink}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors"
          >
            <TelegramPaperPlaneIcon className="w-4 h-4" />
            <span>{t('auth.telegramOpenBotBtn', { bot: `@${botUsername}` })}</span>
          </a>
        </div>
      ) : (
        <Button
          type="button"
          onClick={handleStart}
          loading={starting}
          disabled={starting || !phone}
          className="w-full py-2.5 text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg flex items-center justify-center gap-2"
        >
          <TelegramPaperPlaneIcon className="w-4 h-4" />
          <span>{starting ? t('auth.telegramPreparing') : t('auth.telegramStartBtn')}</span>
        </Button>
      )}
    </div>
  );
}
