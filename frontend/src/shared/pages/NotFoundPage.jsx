import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/modules/auth-identity';
import { useTranslation } from '@/shared/i18n';
import { Button, GurshaLogo } from '@/shared/ui';
import { getHomeRouteForRole, getPortalLabelForRole, normalizeRole } from '@/shared/utils';

export default function NotFoundPage() {
  const { user } = useAuth();
  const { t, lang } = useTranslation();
  const role = normalizeRole(user);
  const homeRoute = getHomeRouteForRole(role);
  const homeLabel = getPortalLabelForRole(role);
  const translatedPortal =
    role === 'guest'
      ? lang === 'am'
        ? 'ዋና ገጽ'
        : 'Home'
      : t(`common.portals.${role}`, homeLabel);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6 space-y-5">
      <GurshaLogo size="lg" showWordmark={false} />
      <div className="space-y-1.5">
        <span className="font-display text-5xl font-bold text-white tracking-tight block">404</span>
        <h1 className="font-display text-xl font-bold text-slate-200">{t('admin.notFoundTitle')}</h1>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          {t('admin.notFoundBody')}
        </p>
      </div>
      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
        <Link to={homeRoute}>
          <Button variant="primary" size="md" className="font-bold bg-emerald-600 hover:bg-emerald-500">
            {t('admin.backToPortal', { portal: translatedPortal })}
          </Button>
        </Link>

        {role === 'viewer' && (
          <Link to="/wallet">
            <Button variant="secondary" size="md" className="bg-[#0e121b] border-white/[0.1] text-slate-200">
              {t('landing.cashoutShopBtn')}
            </Button>
          </Link>
        )}

        {role === 'admin' && (
          <Link to="/admin/payouts">
            <Button variant="secondary" size="md" className="bg-[#0e121b] border-white/[0.1] text-slate-200">
              {t('landing.disbursementQueueBtn')}
            </Button>
          </Link>
        )}

        {role === 'advertiser' && (
          <Link to="/settings">
            <Button variant="secondary" size="md" className="bg-[#0e121b] border-white/[0.1] text-slate-200">
              {t('landing.accountSettings')}
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}
