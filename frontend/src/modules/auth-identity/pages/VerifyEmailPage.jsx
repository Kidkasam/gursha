import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { verifyEmailTokenApi } from '../api/authApi';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '@/shared/i18n';
import { getHomeRouteForRole } from '@/shared/utils';
import { Button, IconAlertCircle, IconCheckCircle, Spinner } from '@/shared/ui';

const inflightVerifications = new Map();

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user, refreshUser } = useAuth();
  const { t } = useTranslation();

  const uid = searchParams.get('uid') || '';
  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const [status, setStatus] = useState(() => (!uid || !token || !email ? 'invalid' : 'verifying'));
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!uid || !token || !email) {
      setStatus('invalid');
      setMessage(t('auth.verifyEmailMissingErr'));
      return;
    }

    const requestKey = `${uid}:${email}:${token}`;
    if (!inflightVerifications.has(requestKey)) {
      inflightVerifications.set(
        requestKey,
        verifyEmailTokenApi({ uid: Number(uid), email, token })
      );
    }

    let cancelled = false;
    inflightVerifications
      .get(requestKey)
      .then(async (res) => {
        if (cancelled) return;
        setStatus('verified');
        setMessage(res?.message || t('auth.verifyEmailSuccessDesc'));
        if (isAuthenticated) {
          await refreshUser?.();
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(err?.response?.data?.message || t('auth.verifyEmailFailedErr'));
      });

    return () => {
      cancelled = true;
    };
  }, [uid, token, email, isAuthenticated, refreshUser, t]);

  const targetRoute = isAuthenticated ? getHomeRouteForRole(user) : '/login';
  const targetLabel = isAuthenticated ? t('auth.returnToWorkspaceBtn') : t('common.signIn');

  return (
    <div className="space-y-5 text-center py-2">
      {status === 'verifying' && (
        <div className="space-y-3 py-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center mx-auto">
            <Spinner />
          </div>
          <h2 className="font-display text-xl font-bold text-white">{t('auth.verifyEmailCheckingTitle')}</h2>
          <p className="text-xs text-slate-400">{email || t('common.loading')}</p>
        </div>
      )}

      {status === 'verified' && (
        <div className="space-y-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center mx-auto">
            <IconCheckCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">{t('auth.verifyEmailSuccessTitle')}</h2>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">{message}</p>
          </div>
          <Link to={targetRoute} className="block">
            <Button className="w-full py-2.5 text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg">
              {targetLabel} &rarr;
            </Button>
          </Link>
        </div>
      )}

      {(status === 'error' || status === 'invalid') && (
        <div className="space-y-4">
          <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-400 flex items-center justify-center mx-auto">
            <IconAlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">{t('auth.verifyEmailFailedTitle')}</h2>
            <p className="text-xs text-rose-300/90 mt-1 leading-relaxed">{message}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Link to={isAuthenticated ? '/settings' : '/login'} className="block">
              <Button className="w-full py-2.5 text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg">
                {isAuthenticated ? t('nav.accountSettings') : t('common.signIn')} &rarr;
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
