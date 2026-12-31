import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  changePasswordApi,
  fetchAdvertiserKybDocumentBlobApi,
  sendEmailVerificationApi,
  submitAdvertiserKybApi,
  updateDemographicsApi,
} from '../api/authApi';
import PhoneVerificationPanel from '../components/PhoneVerificationPanel';
import { fetchWalletOverviewApi } from '@/modules/ledger-wallet/api/walletApi';
import { fetchManagedCampaignsApi } from '@/modules/campaign-media/api/campaignApi';
import { fetchAdminOverviewApi } from '@/modules/analytics-reporting/api/analyticsApi';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import {
  Button,
  Modal,
  TextInput,
  Dropdown,
  SlidingTabs,
  StatusPill,
  IconUser,
  IconShieldCheck,
  IconAlertCircle,
  IconBuilding,
  IconWallet,
  IconZap,
  IconCheck,
  IconCopy,
  IconSettings,
} from '@/shared/ui';
import {
  extractApiErrorMessage,
  extractApiFieldErrors,
  formatDate,
  formatFileSize,
  formatMonthYear,
  formatETB,
  getHomeRouteForRole,
  getPortalLabelForRole,
  getRoleDisplayTitle,
  normalizeRole,
  validateKybDocumentFile,
} from '@/shared/utils';

export default function ProfileSettingsPage() {
  const { user, refreshUser, setUser } = useAuth();
  const { showToast } = useToast();
  const { t, lang, setLang } = useTranslation();

  const ethiopianCities = useMemo(
    () => [
      { label: t('common.cities.Addis Ababa'), value: 'Addis Ababa' },
      { label: t('common.cities.Hawassa'), value: 'Hawassa' },
      { label: t('common.cities.Adama'), value: 'Adama' },
      { label: t('common.cities.Dire Dawa'), value: 'Dire Dawa' },
      { label: t('common.cities.Bahir Dar'), value: 'Bahir Dar' },
      { label: t('common.cities.Mekelle'), value: 'Mekelle' },
      { label: t('common.cities.Gondar'), value: 'Gondar' },
      { label: t('common.cities.Jimma'), value: 'Jimma' },
    ],
    [t]
  );

  const role = normalizeRole(user);
  const isViewer = role === 'viewer';
  const isAdvertiser = role === 'advertiser';
  const isAdmin = role === 'admin';
  const roleLabel = t(`common.roles.${role}`, getRoleDisplayTitle(role));
  const homeRoute = getHomeRouteForRole(role);
  const homeLabel = t(`common.portals.${role}`, getPortalLabelForRole(role));

  const location = useLocation();
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const params = new URLSearchParams(location.search);
      const tab = params.get('tab');
      if (tab === 'overview' || tab === 'edit' || tab === 'security') return tab;
      if (location.hash === '#kyb') return 'security';
    } catch {
      // ignore SSR/location fallback
    }
    return 'overview';
  }); // 'overview' | 'edit' | 'security'
  const [copiedId, setCopiedId] = useState(false);

  // Role-scoped live summary data
  const [roleStatsLoading, setRoleStatsLoading] = useState(true);
  const [walletData, setWalletData] = useState(null);
  const [managedCampaigns, setManagedCampaigns] = useState([]);
  const [adminOverview, setAdminOverview] = useState(null);

  // Editable Profile / Demographics state
  const [fullName, setFullName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [companyName, setCompanyName] = useState(user?.company_name || '');
  const [birthDate, setBirthDate] = useState(user?.demographics?.birth_date || user?.birth_date || '');
  const [gender, setGender] = useState(user?.demographics?.gender || user?.gender || '');
  const [city, setCity] = useState(user?.demographics?.city || user?.city || 'Addis Ababa');
  const [saving, setSaving] = useState(false);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);
  const [sendingEmailVerify, setSendingEmailVerify] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState('');

  // Advertiser KYB state
  const kybLicenseInputRef = useRef(null);
  const [tinNumberInput, setTinNumberInput] = useState(user?.tin_number || '');
  const [kybCompanyInput, setKybCompanyInput] = useState(user?.company_name || '');
  const [kybLicenseFile, setKybLicenseFile] = useState(null);
  const [kybErrors, setKybErrors] = useState({});
  const [submittingKyb, setSubmittingKyb] = useState(false);
  const [openingKybDoc, setOpeningKybDoc] = useState(false);
  const [kybDocModalOpen, setKybDocModalOpen] = useState(false);
  const [kybDocPreviewUrl, setKybDocPreviewUrl] = useState('');
  const [kybDocMime, setKybDocMime] = useState('');
  const [kybDocError, setKybDocError] = useState('');

  // Sync deep-link ?tab=security#kyb query/hash params on navigation
  useEffect(() => {
    const params = new URLSearchParams(location.search || '');
    const tabParam = params.get('tab');
    const wantsKyb = location.hash === '#kyb';
    if (wantsKyb) {
      setActiveTab('security');
      if (typeof document !== 'undefined') {
        requestAnimationFrame(() => {
          document.getElementById('kyb')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    } else if (tabParam === 'overview' || tabParam === 'edit' || tabParam === 'security') {
      setActiveTab(tabParam);
    }
  }, [location.search, location.hash]);

  useEffect(() => {
    return () => {
      if (kybDocPreviewUrl) {
        URL.revokeObjectURL(kybDocPreviewUrl);
      }
    };
  }, [kybDocPreviewUrl]);

  // Sync form inputs when fresh user object arrives from /auth/me
  useEffect(() => {
    if (!user) return;
    setFullName(user.name || '');
    setEmail(user.email || '');
    setCompanyName(user.company_name || '');
    setBirthDate(user.demographics?.birth_date || user.birth_date || '');
    setGender(user.demographics?.gender || user.gender || '');
    setCity(user.demographics?.city || user.city || 'Addis Ababa');
    setTinNumberInput(user.tin_number || '');
    setKybCompanyInput(user.company_name || '');
  }, [user]);

  // Fetch real role-appropriate telemetry & recent activity
  useEffect(() => {
    let active = true;
    setRoleStatsLoading(true);

    const load = async () => {
      try {
        if (role === 'viewer') {
          const res = await fetchWalletOverviewApi(1);
          if (active) setWalletData(res);
        } else if (role === 'advertiser') {
          const res = await fetchManagedCampaignsApi();
          const list = Array.isArray(res?.data) ? res.data : [];
          if (active) setManagedCampaigns(list);
        } else if (role === 'admin') {
          const res = await fetchAdminOverviewApi(30);
          if (active) setAdminOverview(res?.data || res);
        }
      } catch (err) {
        if (import.meta.env?.DEV) {
          console.warn('Profile stats load warning:', err);
        }
      } finally {
        if (active) setRoleStatsLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [role]);

  const userInitials = useMemo(() => {
    const raw = user?.name || roleLabel;
    return raw
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }, [user?.name, roleLabel]);

  const joinedLabel = useMemo(() => {
    if (!user?.created_at) return t('profile.activeMember');
    return `${t('profile.joinedPrefix')}${formatMonthYear(user.created_at, lang)}`;
  }, [user?.created_at, lang, t]);

  const phoneVerified = Boolean(user?.phone_verified);
  const emailVerified = Boolean(user?.email_verified || user?.email_verified_at);
  const kybStatus = user?.advertiser_verified
    ? 'verified'
    : String(user?.kyb_status || 'unverified').toLowerCase();
  const currentCity = user?.demographics?.city || user?.city || 'Addis Ababa';
  const translatedCity = t(`common.cities.${currentCity}`, currentCity);
  const currentAgeBracket = user?.age_bracket || (user?.age ? String(user.age) : null);
  const deviceFingerprint =
    typeof window !== 'undefined' ? localStorage.getItem('gursha_device_fingerprint') : '';

  const handleCopyId = () => {
    const idText = `GUR-${role.toUpperCase()}-${user?.id || '0'}`;
    navigator.clipboard?.writeText(idText);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
    showToast(t('profile.copiedIdToast', { id: idText }), 'info');
  };

  const handleSendEmailVerification = async () => {
    setSendingEmailVerify(true);
    try {
      const res = await sendEmailVerificationApi();
      if (res?.dev_verify_url) {
        setDevVerifyUrl(res.dev_verify_url);
      }
      if (res?.email_verified) {
        await refreshUser?.();
      }
      showToast(res?.message || t('profile.emailVerifySentToast'), 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || t('profile.emailVerifyErrToast'), 'error');
    } finally {
      setSendingEmailVerify(false);
    }
  };

  const openKybSection = () => {
    setActiveTab('security');
    if (typeof document !== 'undefined') {
      requestAnimationFrame(() => {
        document.getElementById('kyb')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const handleKybFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;

    const check = validateKybDocumentFile(file);
    if (!check.ok) {
      const msg =
        check.errorType === 'size'
          ? t('profile.kybFileTooLargeErr', { size: formatFileSize(file.size) })
          : t('profile.kybFileTypeErr');
      setKybLicenseFile(null);
      setKybErrors((prev) => ({ ...prev, business_license: msg, general: '' }));
      e.target.value = '';
      showToast(msg, 'error');
      return;
    }

    setKybLicenseFile(file);
    setKybErrors((prev) => ({ ...prev, business_license: '', general: '' }));
  };

  const clearSelectedKybFile = () => {
    setKybLicenseFile(null);
    if (kybLicenseInputRef.current) {
      kybLicenseInputRef.current.value = '';
    }
    setKybErrors((prev) => ({ ...prev, business_license: '' }));
  };

  const handleSubmitKyb = async (e) => {
    e.preventDefault();
    setKybErrors({});

    const nextErrs = {};
    const trimmedCompany = String(kybCompanyInput || '').trim();
    if (!user?.company_name && trimmedCompany.length < 2) {
      nextErrs.company_name = t('profile.kybCompanyRequiredErr');
    }

    const cleanTin = String(tinNumberInput || '').replace(/[\s-]+/g, '').trim();
    if (!/^\d{10}$/.test(cleanTin)) {
      nextErrs.tin_number = t('profile.kybInvalidTinErr');
    }

    if (!user?.has_business_license && !kybLicenseFile) {
      nextErrs.business_license = t('profile.kybFileRequiredErr');
    } else if (kybLicenseFile) {
      const fileCheck = validateKybDocumentFile(kybLicenseFile);
      if (!fileCheck.ok) {
        nextErrs.business_license =
          fileCheck.errorType === 'size'
            ? t('profile.kybFileTooLargeErr', { size: formatFileSize(kybLicenseFile.size) })
            : t('profile.kybFileTypeErr');
      }
    }

    if (Object.keys(nextErrs).length > 0) {
      setKybErrors(nextErrs);
      showToast(Object.values(nextErrs)[0], 'error');
      return;
    }

    setSubmittingKyb(true);
    try {
      const formData = new FormData();
      formData.append('tin_number', cleanTin);
      if (trimmedCompany) {
        formData.append('company_name', trimmedCompany);
      }
      if (kybLicenseFile) {
        formData.append('business_license', kybLicenseFile);
      }

      const res = await submitAdvertiserKybApi(formData);
      if (res?.data) {
        setUser?.(res.data);
        localStorage.setItem('gursha_user', JSON.stringify(res.data));
      } else {
        await refreshUser?.();
      }
      setKybLicenseFile(null);
      if (kybLicenseInputRef.current) {
        kybLicenseInputRef.current.value = '';
      }
      showToast(t('profile.kybSubmittedToast'), 'success');
    } catch (err) {
      const fieldErrs = extractApiFieldErrors(err);
      const generalMsg = extractApiErrorMessage(err, t('profile.kybErr'));
      setKybErrors({
        ...fieldErrs,
        ...(Object.keys(fieldErrs).length === 0 ? { general: generalMsg } : {}),
      });
      showToast(generalMsg, 'error');
    } finally {
      setSubmittingKyb(false);
    }
  };

  const closeOwnKybDocModal = () => {
    if (kybDocPreviewUrl) {
      URL.revokeObjectURL(kybDocPreviewUrl);
    }
    setKybDocModalOpen(false);
    setKybDocPreviewUrl('');
    setKybDocMime('');
    setKybDocError('');
  };

  const handleOpenOwnKybDoc = async () => {
    if (!user?.id || !user?.has_business_license) return;
    if (kybDocPreviewUrl) {
      URL.revokeObjectURL(kybDocPreviewUrl);
      setKybDocPreviewUrl('');
    }
    setKybDocError('');
    setKybDocMime('');
    setKybDocModalOpen(true);
    setOpeningKybDoc(true);
    try {
      const blob = await fetchAdvertiserKybDocumentBlobApi(user.id);
      const url = URL.createObjectURL(blob);
      setKybDocPreviewUrl(url);
      setKybDocMime(blob.type || '');
    } catch (err) {
      const msg = extractApiErrorMessage(err, t('profile.kybDocLoadErr'));
      setKybDocError(msg);
      showToast(msg, 'error');
    } finally {
      setOpeningKybDoc(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast(t('profile.emptyNameErr'), 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: fullName.trim(),
        email: email.trim() ? email.trim().toLowerCase() : null,
        city: city || null,
        ...(isAdvertiser ? { company_name: companyName.trim() } : {}),
        ...(isViewer
          ? {
              birth_date: birthDate || null,
              gender: gender || null,
            }
          : {}),
      };

      const response = await updateDemographicsApi(payload);
      const refreshed = await refreshUser?.();
      if (!refreshed && user) {
        const merged = {
          ...user,
          name: response?.data?.name || payload.name,
          email: response?.data?.email ?? payload.email ?? user.email,
          company_name: response?.data?.company_name ?? payload.company_name ?? user.company_name,
          city: response?.data?.city ?? payload.city,
          birth_date: response?.data?.birth_date ?? payload.birth_date,
          gender: response?.data?.gender ?? payload.gender,
          demographics: response?.data || payload,
        };
        setUser(merged);
        localStorage.setItem('gursha_user', JSON.stringify(merged));
      }

      showToast(t('profile.savedToast'), 'success');
      setActiveTab('overview');
    } catch (err) {
      if (import.meta.env?.DEV) {
        console.error('Failed to update profile:', err);
      }
      showToast(err?.response?.data?.message || t('profile.saveFailedErr'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordErrors({});

    const errs = {};
    if (!currentPassword) errs.current_password = t('auth.passwordRequiredErr');
    if (newPassword.length < 8) errs.password = t('profile.passwordMin8Err');
    if (newPassword !== confirmNewPassword) errs.password_confirmation = t('profile.passwordMismatchErr');

    if (Object.keys(errs).length > 0) {
      setPasswordErrors(errs);
      return;
    }

    setSavingPassword(true);
    try {
      await changePasswordApi({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmNewPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast(t('profile.passwordUpdatedToast'), 'success');
    } catch (err) {
      if (err?.response?.data?.errors) {
        const errsMap = {};
        for (const [k, v] of Object.entries(err.response.data.errors)) {
          errsMap[k] = Array.isArray(v) ? v[0] : v;
        }
        setPasswordErrors(errsMap);
      } else {
        showToast(err?.response?.data?.message || t('profile.saveFailedErr'), 'error');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  // Build authentic 4-card stats & recent activity rows per role
  const { statCards, recentItems, aboutSummary, capabilityTags } = useMemo(() => {
    if (isViewer) {
      const balance = Number(
        walletData?.balance?.available_balance ?? walletData?.available_balance ?? 0
      );
      const txs = Array.isArray(walletData?.transactions?.data)
        ? walletData.transactions.data
        : Array.isArray(walletData?.transactions)
        ? walletData.transactions
        : [];
      const totalTxCount = Number(walletData?.transactions?.meta?.total ?? txs.length);
      const creditsCount = txs.filter(
        (tx) => tx.type?.includes('CREDIT') || Number(tx.amount) > 0
      ).length;
      const toGate = Math.max(0, 100 - balance);
      const viewerTags = t('profile.tagsViewer');

      return {
        statCards: [
          {
            label: t('profile.stats.availableVault'),
            value: roleStatsLoading ? '...' : formatETB(balance),
            icon: <IconWallet className="w-4 h-4" />,
            tone: 'text-emerald-400 bg-[#09090b] border-emerald-500/25',
          },
          {
            label: t('profile.stats.verifiedCredits'),
            value: roleStatsLoading ? '...' : `${creditsCount} / ${totalTxCount}`,
            icon: <IconCheck className="w-4 h-4" />,
            tone: 'text-zinc-300 bg-[#09090b] border-white/[0.08]',
          },
          {
            label: t('profile.stats.cashoutGate'),
            value: roleStatsLoading
              ? '...'
              : balance >= 100
              ? t('profile.stats.unlocked')
              : formatETB(toGate) + t('profile.stats.leftSuffix'),
            icon: <IconZap className="w-4 h-4" />,
            tone: 'text-zinc-300 bg-[#09090b] border-white/[0.08]',
          },
          {
            label: t('profile.stats.audienceCohort'),
            value: currentAgeBracket
              ? t('profile.yrsSuffix', { age: currentAgeBracket })
              : t('profile.stats.setDob'),
            icon: <IconUser className="w-4 h-4" />,
            tone: 'text-zinc-300 bg-[#09090b] border-white/[0.08]',
          },
        ],
        recentItems: txs.slice(0, 4).map((tx) => ({
          id: tx.id,
          title:
            tx.type?.includes('CREDIT') || Number(tx.amount) > 0
              ? t('profile.verifiedRewardLine', { amount: formatETB(tx.amount) })
              : t('profile.withdrawalLine', { amount: formatETB(tx.amount) }),
          subtitle: tx.reference || t('profile.ledgerEntryFallback', { id: tx.id }),
          meta: tx.created_at ? formatDate(tx.created_at) : t('profile.loggedLabel'),
        })),
        aboutSummary: t('profile.aboutViewer'),
        capabilityTags: [
          translatedCity,
          currentAgeBracket
            ? t('profile.ageTag', { age: currentAgeBracket })
            : t('profile.agePending'),
          gender
            ? gender === 'male'
              ? t('profile.maleProfile')
              : t('profile.femaleProfile')
            : t('profile.genderUnset'),
          ...(Array.isArray(viewerTags) ? viewerTags : []),
        ],
      };
    }

    if (isAdvertiser) {
      const activeCount = managedCampaigns.filter((c) => c.status === 'active').length;
      const totalEscrow = managedCampaigns.reduce(
        (sum, c) => sum + Number(c.remaining_budget || 0),
        0
      );
      const totalViews = managedCampaigns.reduce(
        (sum, c) => sum + Number(c.views_count || 0),
        0
      );
      const advTags = t('profile.tagsAdvertiser');

      return {
        statCards: [
          {
            label: t('profile.stats.activeCampaigns'),
            value: roleStatsLoading ? '...' : String(activeCount),
            icon: <IconBuilding className="w-4 h-4" />,
            tone: 'text-emerald-400 bg-[#09090b] border-emerald-500/25',
          },
          {
            label: t('profile.stats.escrowBalance'),
            value: roleStatsLoading ? '...' : formatETB(totalEscrow),
            icon: <IconWallet className="w-4 h-4" />,
            tone: 'text-zinc-300 bg-[#09090b] border-white/[0.08]',
          },
          {
            label: t('profile.stats.totalSessions'),
            value: roleStatsLoading ? '...' : String(totalViews),
            icon: <IconCheck className="w-4 h-4" />,
            tone: 'text-zinc-300 bg-[#09090b] border-white/[0.08]',
          },
          {
            label: t('profile.stats.primaryHub'),
            value: translatedCity,
            icon: <IconShieldCheck className="w-4 h-4" />,
            tone: 'text-zinc-300 bg-[#09090b] border-white/[0.08]',
          },
        ],
        recentItems: managedCampaigns.slice(0, 4).map((c) => ({
          id: c.id,
          title: c.title,
          subtitle: t('profile.escrowCpvLine', {
            escrow: formatETB(c.remaining_budget),
            cpv: formatETB(c.reward_per_view),
          }),
          meta: t(`common.${String(c.status || 'active').toLowerCase()}`, String(c.status || 'active').toUpperCase()),
        })),
        aboutSummary: t('profile.aboutAdvertiser', {
          prefix: user?.company_name ? `${user.company_name} — ` : '',
        }),
        capabilityTags: [
          translatedCity,
          ...(Array.isArray(advTags) ? advTags : []),
        ],
      };
    }

    // Admin
    const financials = adminOverview?.financials || {};
    const telemetry = adminOverview?.telemetry || {};
    const events = Array.isArray(adminOverview?.recent_events) ? adminOverview.recent_events : [];
    const adminTags = t('profile.tagsAdmin');

    return {
      statCards: [
        {
          label: t('profile.stats.activeQuests'),
          value: roleStatsLoading ? '...' : String(telemetry.active_campaigns ?? 0),
          icon: <IconBuilding className="w-4 h-4" />,
          tone: 'text-emerald-400 bg-[#09090b] border-emerald-500/25',
        },
        {
          label: t('profile.stats.escrowReserves'),
          value: roleStatsLoading ? '...' : formatETB(financials.remaining_escrow_budget ?? 0),
          icon: <IconWallet className="w-4 h-4" />,
          tone: 'text-zinc-300 bg-[#09090b] border-white/[0.08]',
        },
        {
          label: t('profile.stats.pendingCashouts'),
          value: roleStatsLoading ? '...' : formatETB(financials.pending_disbursements ?? 0),
          icon: <IconZap className="w-4 h-4" />,
          tone: 'text-zinc-300 bg-[#09090b] border-white/[0.08]',
        },
        {
          label: t('profile.stats.attentionScore'),
          value: roleStatsLoading ? '...' : `${Number(telemetry.attention_score ?? 100)}%`,
          icon: <IconShieldCheck className="w-4 h-4" />,
          tone: 'text-zinc-300 bg-[#09090b] border-white/[0.08]',
        },
      ],
      recentItems: events.slice(0, 4).map((ev) => ({
        id: ev.id,
        title: ev.title,
        subtitle: ev.detail,
        meta: ev.created_at ? formatDate(ev.created_at) : t('profile.recentLabel'),
      })),
      aboutSummary: t('profile.aboutAdmin'),
      capabilityTags: [
        translatedCity,
        ...(Array.isArray(adminTags) ? adminTags : []),
      ],
    };
  }, [
    isViewer,
    isAdvertiser,
    roleStatsLoading,
    walletData,
    managedCampaigns,
    adminOverview,
    currentAgeBracket,
    translatedCity,
    gender,
    user?.company_name,
    t,
  ]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 mb-1">
            {t('profile.eyebrow', { role: roleLabel })}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('profile.title')}
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            {isViewer
              ? t('profile.subtitleViewer')
              : isAdvertiser
              ? t('profile.subtitleAdvertiser')
              : t('profile.subtitleAdmin')}
          </p>
        </div>

        <Link to={homeRoute}>
          <Button
            variant="secondary"
            size="sm"
            className="bg-[#111113] border-white/[0.08] text-zinc-200 hover:text-white rounded-lg text-xs"
          >
            {t('profile.openPortal', { portal: homeLabel })}
          </Button>
        </Link>
      </div>

      {/* ========================================================
          1. ARCHITECTURAL PROFILE DOSSIER CARD
          ======================================================== */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
        {/* Crisp 2px emerald accent rule following strict 60/30/10 palette */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-emerald-500/80"
        />

        <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-lg bg-[#09090b] border border-white/[0.12] flex flex-col items-center justify-center shrink-0">
              <span className="font-display text-xl font-bold text-white tracking-tight leading-none">
                {userInitials}
              </span>
              <span className="w-4 h-[2px] bg-emerald-400 mt-1.5" />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                <span className="uppercase tracking-[0.14em] font-semibold text-emerald-400">
                  {roleLabel}
                </span>
                <span className="text-zinc-600">/</span>
                <span className="text-zinc-400">{t('profile.idLabel', { id: user?.id || '—' })}</span>
                <span className="text-zinc-600">/</span>
                {phoneVerified ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <span className="w-1.5 h-1.5 rotate-45 bg-emerald-400" />
                    {t('profile.phoneVerified')}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('security')}
                    className="inline-flex items-center gap-1.5 text-amber-300 underline decoration-amber-400/50 underline-offset-4 hover:text-amber-200 transition-colors"
                  >
                    <span className="w-1.5 h-1.5 bg-amber-400" />
                    {t('profile.verifyPhoneLink')}
                  </button>
                )}
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
                {user?.name || roleLabel}
              </h2>

              <p className="text-xs text-zinc-400 truncate">
                {isAdvertiser && user?.company_name
                  ? t('profile.advertiserSubtitle', { company: user.company_name })
                  : isAdmin
                  ? t('profile.adminSubtitle')
                  : t('profile.viewerSubtitle', { city: translatedCity })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setActiveTab('edit')}
              className="bg-[#09090b] border-white/[0.1] text-zinc-200 hover:text-white rounded-lg text-xs"
            >
              <IconSettings className="w-3.5 h-3.5" />
              <span>{t('profile.editProfileBtn')}</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyId}
              className="bg-[#09090b] border-white/[0.1] text-zinc-300 hover:text-white rounded-lg text-xs"
            >
              {copiedId ? (
                <IconCheck className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <IconCopy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId ? t('profile.copiedId') : t('profile.copyMemberId')}</span>
            </Button>
          </div>
        </div>

        {/* Ruled Spec Sheet Footer */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/[0.06] bg-[#09090b]/70 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06] text-xs">
          <div className="px-5 py-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-zinc-500 block">
              {t('profile.phoneLine')}
            </span>
            <span className="font-mono text-zinc-200 font-medium mt-0.5 block">
              {user?.phone || t('profile.notSet')}
            </span>
            <span className="text-[11px] font-mono text-zinc-400 mt-0.5 block truncate">
              {user?.email || t('profile.notSet')}
            </span>
          </div>

          <div className="px-5 py-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-zinc-500 block">
              {t('profile.ethiopianHub')}
            </span>
            <span className="text-zinc-200 font-medium mt-0.5 block">
              {t('profile.ethiopiaSuffix', { city: translatedCity })}
            </span>
          </div>

          <div className="px-5 py-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-zinc-500 block">
              {isViewer
                ? t('profile.demographicsCol')
                : isAdvertiser
                ? t('profile.organizationCol')
                : t('profile.clearanceCol')}
            </span>
            <span className="font-mono text-zinc-200 font-medium mt-0.5 block truncate">
              {isViewer
                ? `${
                    currentAgeBracket
                      ? t('profile.yrsSuffix', { age: currentAgeBracket })
                      : t('profile.dobUnset')
                  }${gender ? ` · ${t(`common.genders.${gender}`, gender)}` : ''}`
                : isAdvertiser
                ? user?.company_name || t('profile.brandSponsor')
                : t('profile.ledgerParity')}
            </span>
          </div>

          <div className="px-5 py-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-zinc-500 block">
              {t('profile.memberSince')}
            </span>
            <span className="font-mono text-zinc-200 font-medium mt-0.5 block">
              {user?.created_at
                ? joinedLabel.replace(t('profile.joinedPrefix'), '')
                : t('profile.activeMember')}
            </span>
          </div>
        </div>
      </div>

      {/* Inline Alert if Viewer Phone Not Verified Yet */}
      {!phoneVerified && activeTab !== 'security' && (
        <PhoneVerificationPanel
          phone={user?.phone}
          compact
          onVerified={() => refreshUser?.()}
        />
      )}

      {/* Inline Alert if Advertiser Business Verification (KYB) Needs Completion */}
      {isAdvertiser && kybStatus !== 'verified' && activeTab !== 'security' && (
        <div
          className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            kybStatus === 'rejected'
              ? 'border-rose-500/35 bg-rose-500/[0.08]'
              : 'border-amber-500/35 bg-amber-500/[0.08]'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                kybStatus === 'rejected'
                  ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                  : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
              }`}
            >
              <IconShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white">
                {kybStatus === 'pending'
                  ? t('advertiser.kybBannerPendingTitle')
                  : kybStatus === 'rejected'
                  ? t('advertiser.kybBannerRejectedTitle')
                  : t('advertiser.kybBannerUnverifiedTitle')}
              </p>
              <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed">
                {kybStatus === 'pending'
                  ? t('advertiser.kybBannerPendingBody', { tin: user?.tin_number || '—' })
                  : kybStatus === 'rejected'
                  ? t('profile.kybRejectedNote', {
                      reason: user?.kyb_rejection_reason || t('common.rejected'),
                    })
                  : t('advertiser.kybBannerUnverifiedBody')}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={openKybSection}
            className="bg-[#09090b] border-white/[0.14] text-amber-200 hover:text-white rounded-lg text-xs shrink-0"
          >
            {t('advertiser.kybOpenSettingsBtn')}
          </Button>
        </div>
      )}

      {/* ========================================================
          2. SECTION TAB BAR (Overview | Edit Profile | Verification & Security)
          ======================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          tabs={[
            { id: 'overview', label: t('profile.tabOverview') },
            {
              id: 'edit',
              label: isViewer ? t('profile.tabEditDemo') : t('profile.tabEditProfile'),
            },
            { id: 'security', label: t('profile.tabSecurity') },
          ]}
          activeId={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {/* ========================================================
          TAB 1: OVERVIEW (4 Real Stats + About/Activity + Standing/Rails)
          ======================================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-5 animate-fade-in">
          {/* 4 Live Stat Cards Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-white/[0.08] bg-[#111113] p-4 flex items-center gap-3.5"
              >
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${card.tone}`}
                >
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <p className="font-display text-lg sm:text-xl font-bold text-white font-mono truncate">
                    {card.value}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">{card.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Asymmetric 2-Column Content Row (About/Activity + Capabilities/Standing) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Left (7): About & Recent Real Activity */}
            <div className="xl:col-span-7 rounded-xl border border-white/[0.08] bg-[#111113] p-5 space-y-5">
              <div>
                <h3 className="font-display text-base font-bold text-white tracking-tight">
                  {t('profile.aboutTitle')}
                </h3>
                <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">{aboutSummary}</p>
              </div>

              <div className="pt-4 border-t border-white/[0.07] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono uppercase tracking-[0.14em] text-zinc-400">
                    {isViewer
                      ? t('profile.recentLedgerActivity')
                      : isAdvertiser
                      ? t('profile.yourCampaigns')
                      : t('profile.recentClearinghouse')}
                  </h4>
                  <Link
                    to={homeRoute}
                    className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                  >
                    {t('common.viewAll')} &rarr;
                  </Link>
                </div>

                {roleStatsLoading ? (
                  <p className="text-xs text-zinc-500 font-mono py-4">
                    {t('profile.loadingActivity')}
                  </p>
                ) : recentItems.length === 0 ? (
                  <p className="text-xs text-zinc-500 font-mono py-4">
                    {t('profile.noActivity')}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {recentItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-lg bg-[#09090b] border border-white/[0.06] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                          <p className="text-[11px] font-mono text-zinc-500 truncate mt-0.5">
                            {item.subtitle}
                          </p>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                          {item.meta}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right (5): Verification Standing & Domestic Capabilities */}
            <div className="xl:col-span-5 rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-base font-bold text-white tracking-tight">
                    {t('profile.verificationScopeTitle')}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t('profile.verificationScopeSub')}
                  </p>
                </div>

                <div className="border-t border-b border-white/[0.06] py-3 text-xs font-mono text-zinc-300 leading-relaxed">
                  {capabilityTags.join('  /  ')}
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {[
                    {
                      label: t('profile.emailVerifyLabel'),
                      ok: Boolean(user?.email && emailVerified),
                      detail: !user?.email
                        ? t('profile.notSet')
                        : emailVerified
                        ? t('common.verified')
                        : t('common.unverified'),
                    },
                    {
                      label: t('profile.otpCheckLabel'),
                      ok: phoneVerified,
                      detail: phoneVerified
                        ? t('common.verified')
                        : t('profile.otpRequiredToWatch'),
                    },
                    {
                      label: t('profile.hardwareBindLabel'),
                      ok: Boolean(deviceFingerprint),
                      detail: deviceFingerprint
                        ? t('profile.activeStatus')
                        : t('profile.initializingStatus'),
                    },
                    ...(isAdvertiser
                      ? [
                          {
                            label: t('profile.kybStandingLabel'),
                            ok: kybStatus === 'verified',
                            detail: t(`profile.kybStatus.${kybStatus}`, kybStatus),
                            action:
                              kybStatus !== 'verified' ? (
                                <button
                                  type="button"
                                  onClick={openKybSection}
                                  className="text-[11px] font-mono text-amber-300 hover:text-amber-200 underline underline-offset-4"
                                >
                                  {t('profile.kybCompleteAction')}
                                </button>
                              ) : null,
                          },
                        ]
                      : []),
                    {
                      label: isViewer
                        ? t('profile.demographicCheckViewer')
                        : t('profile.demographicCheckOrg'),
                      ok: isViewer
                        ? Boolean(birthDate && gender && currentCity)
                        : Boolean(currentCity),
                      detail: isViewer
                        ? birthDate && gender
                          ? t('profile.completeLabel')
                          : t('profile.completeProfileLabel')
                        : translatedCity,
                    },
                  ].map((check) => (
                    <div
                      key={check.label}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <span className="text-zinc-300 font-medium">{check.label}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        {check.action}
                        <StatusPill
                          status={check.detail}
                          tone={check.ok ? 'emerald' : 'amber'}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-zinc-500">
                <span>{t('profile.roleScopeLabel')}</span>
                <span className="text-zinc-300 uppercase">{roleLabel}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 2: EDIT PROFILE & DEMOGRAPHICS
          ======================================================== */}
      {activeTab === 'edit' && (
        <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-6 max-w-3xl space-y-5 animate-fade-in">
          <div className="border-b border-white/[0.07] pb-3">
            <h3 className="font-display text-base font-bold text-white tracking-tight">
              {isViewer ? t('profile.editViewerTitle') : t('profile.editOrgTitle')}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isViewer ? t('profile.editViewerSub') : t('profile.editOrgSub')}
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput
                label={t('profile.fullName')}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />

              {isAdvertiser ? (
                <TextInput
                  label={t('profile.companyName')}
                  placeholder={t('profile.companyPlaceholder')}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              ) : (
                <TextInput
                  label={t('auth.registeredPhone')}
                  value={user?.phone || ''}
                  disabled
                />
              )}
            </div>

            <TextInput
              type="email"
              label={t('profile.emailField')}
              placeholder={t('profile.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            {isViewer && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput
                  type="date"
                  label={t('profile.dobField')}
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                />

                <Dropdown
                  label={t('profile.genderField')}
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  options={[
                    { label: t('common.genders.male'), value: 'male' },
                    { label: t('common.genders.female'), value: 'female' },
                  ]}
                />
              </div>
            )}

            <Dropdown
              label={isViewer ? t('profile.cityViewerField') : t('profile.cityOrgField')}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              options={ethiopianCities}
            />

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setActiveTab('overview')}
                className="bg-[#09090b] border-white/[0.08] text-zinc-300 hover:text-white rounded-lg"
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={saving}
                disabled={saving}
                className="font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
              >
                {saving ? t('common.saving') : t('common.saveChanges')}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          TAB 3: VERIFICATION & SECURITY
          ======================================================== */}
      {activeTab === 'security' && (
        <div className="space-y-4 max-w-3xl animate-fade-in">
          {!phoneVerified ? (
            <PhoneVerificationPanel
              phone={user?.phone}
              onVerified={() => {
                refreshUser?.();
                setActiveTab('overview');
              }}
            />
          ) : (
            <div className="rounded-xl border border-emerald-500/25 bg-[#111113] p-5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                  <IconCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    {t('profile.phoneVerifiedHeading')}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t('profile.phoneVerifiedBody', { phone: user?.phone || '' })}
                  </p>
                </div>
              </div>
              <StatusPill status={t('common.verified')} tone="emerald" />
            </div>
          )}

          {/* Advertiser Business Verification (KYB) Card */}
          {isAdvertiser && (
            <div
              id="kyb"
              className="rounded-xl border border-white/[0.08] bg-[#111113] p-5 space-y-4 scroll-mt-24"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-sm font-bold text-white">
                      {t('profile.kybHeading')}
                    </h3>
                    <StatusPill
                      status={t(`profile.kybStatus.${kybStatus}`, kybStatus)}
                      tone={
                        kybStatus === 'verified'
                          ? 'emerald'
                          : kybStatus === 'pending'
                          ? 'amber'
                          : kybStatus === 'rejected'
                          ? 'rose'
                          : 'neutral'
                      }
                    />
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">{t('profile.kybDesc')}</p>
                </div>

                {user?.has_business_license && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={openingKybDoc}
                    onClick={handleOpenOwnKybDoc}
                    className="bg-[#09090b] border-white/[0.1] text-zinc-200 hover:text-white rounded-lg text-xs shrink-0"
                  >
                    {t('profile.viewUploadedDoc')}
                  </Button>
                )}
              </div>

              {kybStatus === 'verified' && (
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300">
                  {t('profile.kybVerifiedNote')}
                </div>
              )}

              {kybStatus === 'pending' && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
                  {user?.kyb_submitted_at
                    ? t('profile.kybSubmittedDateNote', { date: formatDate(user.kyb_submitted_at) })
                    : t('profile.kybPendingNote')}
                </div>
              )}

              {kybStatus === 'rejected' && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                  {t('profile.kybRejectedNote', {
                    reason: user?.kyb_rejection_reason || t('common.rejected'),
                  })}
                </div>
              )}

              {kybErrors.general && (
                <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/35 text-xs text-rose-300 flex items-center gap-2">
                  <IconAlertCircle className="w-4 h-4 shrink-0" />
                  <span>{kybErrors.general}</span>
                </div>
              )}

              <form onSubmit={handleSubmitKyb} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <TextInput
                    label={t('profile.companyName')}
                    placeholder={t('profile.companyPlaceholder')}
                    value={kybCompanyInput}
                    onChange={(e) => {
                      setKybCompanyInput(e.target.value);
                      setKybErrors((prev) => ({ ...prev, company_name: '' }));
                    }}
                    error={kybErrors.company_name}
                    required={!user?.company_name}
                  />
                  <div>
                    <TextInput
                      label={t('profile.tinLabel')}
                      placeholder={t('profile.tinPlaceholder')}
                      value={tinNumberInput}
                      inputMode="numeric"
                      maxLength={14}
                      onChange={(e) => {
                        setTinNumberInput(e.target.value);
                        setKybErrors((prev) => ({ ...prev, tin_number: '' }));
                      }}
                      error={kybErrors.tin_number}
                      required
                    />
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 mt-1 px-0.5">
                      <span>{t('auth.tinHelpNote')}</span>
                      <span
                        className={`shrink-0 ml-2 ${
                          tinNumberInput.replace(/[\s-]+/g, '').length === 10
                            ? 'text-emerald-400'
                            : 'text-zinc-400'
                        }`}
                      >
                        {t('auth.tinDigitsCounter', {
                          count: tinNumberInput.replace(/\D+/g, '').length,
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div
                    className={`rounded-lg border border-dashed bg-[#09090b] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      kybErrors.business_license ? 'border-rose-500/60' : 'border-white/[0.14]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-200">{t('profile.kybLicenseLabel')}</p>
                      <p className="text-[11px] font-mono text-zinc-400 mt-0.5 truncate">
                        {kybLicenseFile
                          ? `${kybLicenseFile.name} (${formatFileSize(kybLicenseFile.size)})`
                          : user?.has_business_license
                          ? t('profile.kybUploadedFileOnRecord')
                          : 'PDF, PNG, JPG'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {kybLicenseFile && (
                        <button
                          type="button"
                          onClick={clearSelectedKybFile}
                          className="px-2.5 py-1.5 rounded-lg border border-white/[0.08] text-[11px] font-mono text-zinc-400 hover:text-white"
                        >
                          {t('profile.kybClearFile')}
                        </button>
                      )}
                      <label className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer transition shrink-0">
                        <input
                          ref={kybLicenseInputRef}
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                          className="sr-only"
                          onChange={handleKybFileChange}
                        />
                        {t('profile.kybChooseFile')}
                      </label>
                    </div>
                  </div>
                  {kybErrors.business_license && (
                    <span className="text-[11px] font-medium text-red-400 mt-1 block">
                      {kybErrors.business_license}
                    </span>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    variant="primary"
                    loading={submittingKyb}
                    disabled={submittingKyb}
                    className="font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
                  >
                    {kybStatus === 'pending' || kybStatus === 'rejected' || kybStatus === 'verified'
                      ? t('profile.kybResubmitBtn')
                      : t('profile.kybSubmitBtn')}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* Email Ownership Verification Card */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-sm font-bold text-white">
                    {t('profile.emailVerifyHeading')}
                  </h3>
                  <StatusPill
                    status={
                      !user?.email
                        ? t('profile.notSet')
                        : emailVerified
                        ? t('common.verified')
                        : t('common.unverified')
                    }
                    tone={!user?.email ? 'neutral' : emailVerified ? 'emerald' : 'amber'}
                  />
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {user?.email
                    ? emailVerified
                      ? t('profile.emailVerifiedBody', { email: user.email })
                      : t('profile.emailUnverifiedBody', { email: user.email })
                    : t('profile.emailMissingBody')}
                </p>
              </div>

              {user?.email && !emailVerified && (
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  loading={sendingEmailVerify}
                  disabled={sendingEmailVerify}
                  onClick={handleSendEmailVerification}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg shrink-0"
                >
                  {sendingEmailVerify ? t('common.saving') : t('profile.sendVerifyEmailBtn')}
                </Button>
              )}

              {!user?.email && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setActiveTab('edit')}
                  className="bg-[#09090b] border-white/[0.08] text-zinc-200 rounded-lg shrink-0"
                >
                  {t('profile.addEmailBtn')}
                </Button>
              )}
            </div>

            {devVerifyUrl && (
              <div className="p-3 rounded-lg bg-[#09090b] border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-zinc-400">{t('auth.devResetNotice')}</span>
                <a
                  href={devVerifyUrl}
                  className="font-bold text-emerald-400 hover:underline font-mono"
                >
                  {t('profile.openVerifyShortcutBtn')}
                </a>
              </div>
            )}
          </div>

          {/* Interface Language Preference Selector */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                {t('profile.languagePrefHeading')}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {t('profile.languagePrefDesc')}
              </p>
            </div>
            <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#09090b] p-0.5 text-xs shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  lang === 'en' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t('common.english')}
              </button>
              <button
                type="button"
                onClick={() => setLang('am')}
                className={`px-3 py-1.5 rounded-md font-amharic transition-colors ${
                  lang === 'am' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t('common.amharic')}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-5 space-y-4">
            <div className="border-b border-white/[0.06] pb-3">
              <h3 className="font-display text-sm font-bold text-white">
                {t('profile.changePasswordHeading')}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {t('profile.changePasswordDesc')}
              </p>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <TextInput
                type="password"
                label={t('profile.currentPasswordLabel')}
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                error={passwordErrors.current_password}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <TextInput
                  type="password"
                  label={t('profile.newPasswordLabel')}
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  error={passwordErrors.password}
                  required
                />
                <TextInput
                  type="password"
                  label={t('profile.confirmNewPasswordLabel')}
                  placeholder="••••••••"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  error={passwordErrors.password_confirmation}
                  required
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={savingPassword}
                  disabled={savingPassword}
                  className="font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
                >
                  {savingPassword ? t('profile.updatingPassword') : t('profile.updatePasswordBtn')}
                </Button>
              </div>
            </form>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-white">
              {t('profile.deviceGuardHeading')}
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {t('profile.deviceGuardBody')}
            </p>
            <div className="p-3 rounded-lg bg-[#09090b] border border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="text-zinc-400">{t('profile.fingerprintTokenLabel')}</span>
              <span className="text-emerald-400">
                {deviceFingerprint || t('profile.pendingGen')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Inline Advertiser KYB License Preview Modal (Popup-Blocker Safe) */}
      <Modal
        isOpen={kybDocModalOpen}
        onClose={closeOwnKybDocModal}
        maxWidth="max-w-xl"
        title={t('profile.kybDocModalTitle', {
          brand: user?.company_name || user?.name || '',
        })}
      >
        <div className="space-y-4">
          {openingKybDoc ? (
            <p className="text-xs font-mono text-zinc-400 py-8 text-center">{t('common.loading')}</p>
          ) : kybDocError ? (
            <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/35 text-xs text-rose-200 flex items-center gap-2">
              <IconAlertCircle className="w-4 h-4 shrink-0" />
              <span>{kybDocError}</span>
            </div>
          ) : !kybDocPreviewUrl ? (
            <p className="text-xs text-zinc-500 py-4 text-center">{t('adminUsers.kybNoDocument')}</p>
          ) : kybDocMime.startsWith('image/') ? (
            <img
              src={kybDocPreviewUrl}
              alt={t('profile.kybLicenseLabel')}
              className="max-h-80 w-full object-contain rounded-lg border border-white/[0.08] bg-black"
            />
          ) : (
            <iframe
              title={t('profile.kybLicenseLabel')}
              src={kybDocPreviewUrl}
              className="w-full h-80 rounded-lg border border-white/[0.08] bg-white"
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
            {kybDocPreviewUrl ? (
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                <a
                  href={kybDocPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:underline"
                >
                  {t('profile.kybDocOpenNewTab')}
                </a>
                <a
                  href={kybDocPreviewUrl}
                  download={`gursha-kyb-${user?.id || 'license'}`}
                  className="text-zinc-300 hover:text-white underline"
                >
                  {t('profile.kybDocDownload')}
                </a>
              </div>
            ) : (
              <span />
            )}

            <Button type="button" variant="secondary" size="sm" onClick={closeOwnKybDocModal}>
              {t('advertiser.closeBtn')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
