import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, TextInput, Dropdown, TurnstileWidget, IconEye, IconEyeOff } from '@/shared/ui';
import { isTurnstileRequired } from '@/shared/ui/TurnstileWidget';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import {
  extractApiErrorMessage,
  extractApiFieldErrors,
  formatFileSize,
  validateKybDocumentFile,
} from '@/shared/utils';
import PhoneOtpInput from './PhoneOtpInput';
import TelegramVerifyPanel from './TelegramVerifyPanel';

export default function RegisterForm({ onSuccess, onSwitchToLogin }) {
  const { register, verifyOtp, sendOtpApi, loading } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();

  const GENDER_OPTIONS = [
    { value: 'male', label: t('common.genders.male') },
    { value: 'female', label: t('common.genders.female') },
  ];

  const CITY_OPTIONS = [
    { value: 'Addis Ababa', label: t('common.cities.Addis Ababa') },
    { value: 'Hawassa', label: t('common.cities.Hawassa') },
    { value: 'Adama', label: t('common.cities.Adama') },
    { value: 'Bahir Dar', label: t('common.cities.Bahir Dar') },
    { value: 'Dire Dawa', label: t('common.cities.Dire Dawa') },
    { value: 'Mekelle', label: t('common.cities.Mekelle') },
    { value: 'Gondar', label: t('common.cities.Gondar') },
    { value: 'Jimma', label: t('common.cities.Jimma') },
    { value: 'Other', label: t('common.cities.Other') },
  ];
  
  // Step state
  const [step, setStep] = useState('profile'); // 'profile' | 'otp'
  
  // Form fields
  const [accountRole, setAccountRole] = useState(() => {
    try {
      const requested = new URLSearchParams(window.location.search).get('role');
      return requested === 'advertiser' ? 'advertiser' : 'viewer';
    } catch {
      return 'viewer';
    }
  });
  const [companyName, setCompanyName] = useState('');
  const [tinNumber, setTinNumber] = useState('');
  const [businessLicenseFile, setBusinessLicenseFile] = useState(null);
  const licenseInputRef = useRef(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('phone') || '';
    } catch {
      return '';
    }
  });
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState('');
  const [city, setCity] = useState('Addis Ababa');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  // Errors & Dev OTP
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [devOtp, setDevOtp] = useState('');

  const normalizePhone = (raw) => {
    let clean = String(raw || '').trim().replace(/[\s()-]+/g, '');
    if (clean.startsWith('+251')) {
      clean = '0' + clean.slice(4);
    } else if (clean.startsWith('251')) {
      clean = '0' + clean.slice(3);
    } else if (/^[79]\d{8}$/.test(clean)) {
      clean = '0' + clean;
    }
    return clean;
  };

  const handleLicenseFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;

    const check = validateKybDocumentFile(file);
    if (!check.ok) {
      const msg =
        check.errorType === 'size'
          ? t('profile.kybFileTooLargeErr', { size: formatFileSize(file.size) })
          : t('profile.kybFileTypeErr');
      setBusinessLicenseFile(null);
      setFieldErrors((prev) => ({ ...prev, business_license: msg }));
      e.target.value = '';
      showToast(msg, 'error');
      return;
    }

    setBusinessLicenseFile(file);
    setFieldErrors((prev) => {
      const updated = { ...prev };
      delete updated.business_license;
      return updated;
    });
  };

  const clearLicenseFile = () => {
    setBusinessLicenseFile(null);
    if (licenseInputRef.current) {
      licenseInputRef.current.value = '';
    }
    setFieldErrors((prev) => {
      const updated = { ...prev };
      delete updated.business_license;
      return updated;
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');

    // Client-side quick checks
    const errs = {};
    if (!firstName.trim()) errs.first_name = t('auth.firstNameRequiredErr');
    if (!lastName.trim()) errs.last_name = t('auth.lastNameRequiredErr');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      errs.email = t('auth.emailRequiredErr');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = t('auth.invalidEmailErr');
    }
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone) {
      errs.phone = t('auth.phoneRequiredErr');
    } else if (!/^0[79]\d{8}$/.test(cleanPhone)) {
      errs.phone = t('auth.invalidEthPhoneErr');
    }
    if (accountRole === 'advertiser') {
      if (!companyName.trim() || companyName.trim().length < 2) {
        errs.company_name = t('auth.companyRequiredErr');
      }
      const cleanTin = tinNumber.replace(/[\s-]+/g, '').trim();
      if (businessLicenseFile && !cleanTin) {
        errs.tin_number = t('auth.tinRequiredWithLicenseErr');
      } else if (cleanTin && !/^\d{10}$/.test(cleanTin)) {
        errs.tin_number = t('profile.kybInvalidTinErr');
      }
      if (businessLicenseFile) {
        const docCheck = validateKybDocumentFile(businessLicenseFile);
        if (!docCheck.ok) {
          errs.business_license =
            docCheck.errorType === 'size'
              ? t('profile.kybFileTooLargeErr', { size: formatFileSize(businessLicenseFile.size) })
              : t('profile.kybFileTypeErr');
        }
      }
    } else {
      if (!birthDate) {
        errs.birth_date = t('auth.dobRequiredErr');
      } else {
        const dob = new Date(birthDate);
        const today = new Date();
        let age = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
        if (age < 18) {
          errs.birth_date = t('auth.minAge18Err');
        }
      }
      if (!gender) errs.gender = t('auth.genderRequiredErr');
    }
    if (password.length < 8) errs.password = t('auth.passwordMin8Err');
    if (password !== passwordConfirmation) errs.password_confirmation = t('auth.passwordMismatchErr');
    if (isTurnstileRequired() && !turnstileToken) {
      errs.turnstile = t('auth.turnstileRegErr');
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`;
      const cleanTin = tinNumber.replace(/[\s-]+/g, '').trim();
      let payload;

      if (accountRole === 'advertiser' && businessLicenseFile) {
        const formData = new FormData();
        formData.append('name', fullName);
        formData.append('phone', cleanPhone);
        formData.append('email', cleanEmail);
        formData.append('role', accountRole);
        formData.append('company_name', companyName.trim());
        if (cleanTin) formData.append('tin_number', cleanTin);
        formData.append('business_license', businessLicenseFile);
        formData.append('city', city);
        formData.append('password', password);
        formData.append('password_confirmation', passwordConfirmation);
        if (turnstileToken) formData.append('turnstile_token', turnstileToken);
        payload = formData;
      } else {
        payload = {
          name: fullName,
          phone: cleanPhone,
          email: cleanEmail,
          role: accountRole,
          ...(accountRole === 'advertiser'
            ? {
                company_name: companyName.trim(),
                ...(cleanTin ? { tin_number: cleanTin } : {}),
              }
            : { birth_date: birthDate, gender }),
          city,
          password,
          password_confirmation: passwordConfirmation,
          turnstile_token: turnstileToken,
        };
      }

      const res = await register(payload);

      // Capture dev OTP returned in local environment; initial SMS was already dispatched by backend registration
      if (res.dev_otp) {
        setDevOtp(res.dev_otp);
      }

      showToast(t('auth.accountCreatedToast', { phone: cleanPhone }), 'success');
      setStep('otp');
    } catch (err) {
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      const parsedFieldErrs = extractApiFieldErrors(err);
      if (Object.keys(parsedFieldErrs).length > 0) {
        if (parsedFieldErrs.turnstile_token) {
          parsedFieldErrs.turnstile = parsedFieldErrs.turnstile_token;
          delete parsedFieldErrs.turnstile_token;
        }
        setFieldErrors(parsedFieldErrs);
        showToast(extractApiErrorMessage(err, t('auth.registerFieldsErrToast')), 'error');
      } else {
        const msg = extractApiErrorMessage(err, t('auth.registerConnErrToast'));
        setGeneralError(msg);
        showToast(msg, 'error');
      }
    }
  };

  const handleVerifyOtp = async (code) => {
    setGeneralError('');
    try {
      const verified = await verifyOtp({ phone: normalizePhone(phone), code });
      showToast(t('auth.phoneVerifiedSuccessToast'), 'success');
      onSuccess?.(verified);
    } catch (err) {
      const msg = err.response?.data?.message || t('auth.otpInvalidErr');
      setGeneralError(msg);
      showToast(msg, 'error');
    }
  };

  const handleResendOtp = async () => {
    try {
      const res = await sendOtpApi(normalizePhone(phone));
      if (res.dev_otp) {
        setDevOtp(res.dev_otp);
      }
      showToast(t('auth.otpResentToast'), 'info');
    } catch {
      setGeneralError(t('auth.otpResendFailedErr'));
      showToast(t('auth.otpResendFailedToast'), 'error');
    }
  };

  // STEP 2: Phone Verification Screen
  if (step === 'otp') {
    return (
      <div className="flex flex-col gap-6">
        {/* Progress Bar */}
        <div>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-400 mb-2">
            <span>{t('auth.step2Heading')}</span>
            <span className="text-emerald-400 font-bold">{t('auth.completeLabel')}</span>
          </div>
          <div className="w-full bg-white/[0.06] h-2 rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full w-full transition-all duration-500"></div>
          </div>
        </div>

        <div className="text-center">
          <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 rounded-xl flex items-center justify-center mx-auto mb-3 text-xl font-black">
            ✓
          </div>
          <h3 className="text-xl font-black text-white">{t('auth.otpTitle')}</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {t('auth.otpSubtitle')}{' '}
            <strong className="text-white font-mono text-sm">{phone}</strong>
          </p>
        </div>

        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs rounded-lg flex items-center gap-2">
          <span className="w-5 h-5 rounded-md bg-emerald-500 text-slate-950 flex items-center justify-center font-bold text-[10px] shrink-0">✓</span>
          <span>{t('auth.otpSentNotice')}</span>
        </div>

        {generalError && (
          <div className="p-3 bg-rose-950/60 border border-rose-500/35 text-rose-300 text-xs rounded-lg text-center">
            {generalError}
          </div>
        )}

        <TelegramVerifyPanel
          phone={normalizePhone(phone)}
          onVerified={() => onSuccess?.()}
        />

        <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
          <div className="h-px bg-white/[0.08] flex-1" />
          <span>{t('auth.telegramOrSmsCode')}</span>
          <div className="h-px bg-white/[0.08] flex-1" />
        </div>

        <PhoneOtpInput
          onVerify={handleVerifyOtp}
          onResend={handleResendOtp}
          devOtp={devOtp}
          loading={loading}
        />

        <div className="text-center pt-2 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => setStep('profile')}
            className="text-xs text-slate-400 hover:text-white underline transition"
          >
            {t('auth.changeDetails')}
          </button>
        </div>
      </div>
    );
  }

  // STEP 1: Registration Form
  return (
    <form onSubmit={handleRegister} className="flex flex-col gap-4">
      {/* Progress Bar */}
      <div>
        <div className="flex justify-between items-center text-xs font-semibold text-slate-400 mb-2">
          <span>{t('auth.step1Progress')}</span>
          <span className="text-emerald-400 font-bold">50%</span>
        </div>
        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
          <div className="bg-emerald-500 h-full w-1/2 transition-all duration-500"></div>
        </div>
      </div>

      {generalError && (
        <div className="p-3 bg-red-950/60 border border-red-800 text-red-400 text-xs rounded-xl text-center">
          {generalError}
        </div>
      )}

      {/* Role Selector (Viewer vs Advertiser Brand) */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
        <button
          type="button"
          onClick={() => setAccountRole('viewer')}
          className={`px-3 py-2 rounded-lg text-xs font-bold transition ${
            accountRole === 'viewer'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {t('auth.roleViewerTab')}
        </button>
        <button
          type="button"
          onClick={() => setAccountRole('advertiser')}
          className={`px-3 py-2 rounded-lg text-xs font-bold transition ${
            accountRole === 'advertiser'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {t('auth.roleAdvertiserTab')}
        </button>
      </div>

      {/* First & Last Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextInput
          label={t('auth.firstName')}
          placeholder={t('auth.firstNamePlaceholder')}
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          error={fieldErrors.first_name || fieldErrors.name}
          required
        />
        <TextInput
          label={t('auth.lastName')}
          placeholder={t('auth.lastNamePlaceholder')}
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          error={fieldErrors.last_name}
          required
        />
      </div>

      {/* Ethiopian Phone Number */}
      <div>
        <label className="text-xs font-semibold text-slate-300 block mb-1 uppercase tracking-wider">
          {t('auth.ethiopianPhone')}{' '}
          <span className="text-emerald-400 font-normal lowercase">{t('auth.phoneHint')}</span>
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-xs font-bold border-r pr-2 my-2 border-slate-800 font-mono">
            ET +251
          </div>
          <input
            type="tel"
            placeholder={t('auth.phonePlaceholder')}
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

      {/* Recovery Email */}
      <TextInput
        type="email"
        label={`${t('auth.emailLabel')} ${t('auth.emailHint')}`}
        placeholder={t('auth.emailPlaceholder')}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={fieldErrors.email}
        required
      />

      {accountRole === 'advertiser' ? (
        <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col gap-3">
          <TextInput
            label={t('profile.companyName')}
            placeholder={t('profile.companyPlaceholder')}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            error={fieldErrors.company_name}
            required
          />
          <div>
            <TextInput
              label={t('profile.tinLabel')}
              placeholder={t('profile.tinPlaceholder')}
              value={tinNumber}
              inputMode="numeric"
              maxLength={14}
              onChange={(e) => {
                setTinNumber(e.target.value);
                setFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.tin_number;
                  return next;
                });
              }}
              error={fieldErrors.tin_number}
              required={Boolean(businessLicenseFile)}
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 mt-1">
              <span>{t('auth.tinHelpNote')}</span>
              <span
                className={`shrink-0 ml-2 ${
                  tinNumber.replace(/[\s-]+/g, '').length === 10
                    ? 'text-emerald-400'
                    : 'text-zinc-400'
                }`}
              >
                {t('auth.tinDigitsCounter', {
                  count: tinNumber.replace(/\D+/g, '').length,
                })}
              </span>
            </div>
          </div>
          <div>
            <div
              className={`rounded-lg border border-dashed bg-[#09090b] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                fieldErrors.business_license ? 'border-red-500' : 'border-white/[0.12]'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-200">{t('auth.kybOptionalSignupLabel')}</p>
                <p className="text-[11px] font-mono text-zinc-400 mt-0.5 truncate">
                  {businessLicenseFile
                    ? `${businessLicenseFile.name} (${formatFileSize(businessLicenseFile.size)})`
                    : t('auth.kybOptionalSignupHint')}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {businessLicenseFile && (
                  <button
                    type="button"
                    onClick={clearLicenseFile}
                    className="px-2 py-1 rounded-md border border-white/[0.08] text-[11px] font-mono text-zinc-400 hover:text-white"
                  >
                    {t('profile.kybClearFile')}
                  </button>
                )}
                <label className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer transition shrink-0">
                  <input
                    ref={licenseInputRef}
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                    className="sr-only"
                    onChange={handleLicenseFileChange}
                  />
                  {t('profile.kybChooseFile')}
                </label>
              </div>
            </div>
            {fieldErrors.business_license && (
              <span className="text-xs text-red-400 mt-1 block">{fieldErrors.business_license}</span>
            )}
          </div>
          <Dropdown
            label={t('profile.cityOrgField')}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            options={CITY_OPTIONS}
            error={fieldErrors.city}
          />
        </div>
      ) : (
        /* Demographics Grid: Age Bracket & Gender (Required by Advertisers) */
        <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
              {t('auth.targetingDemo')}
            </span>
            <span className="text-[11px] font-mono text-emerald-400 border-l-2 border-emerald-400 pl-2">
              {t('auth.adMatching')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Date of Birth */}
            <TextInput
              type="date"
              label={t('auth.dateOfBirth')}
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              error={fieldErrors.birth_date}
            />

            {/* Gender */}
            <Dropdown
              label={t('auth.genderLabel')}
              placeholder={t('auth.selectGender')}
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              options={GENDER_OPTIONS}
              error={fieldErrors.gender}
            />
          </div>

          {/* City */}
          <Dropdown
            label={t('auth.currentCity')}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            options={CITY_OPTIONS}
            error={fieldErrors.city}
          />
        </div>
      )}

      {/* Password & Confirmation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <TextInput
            type={showPassword ? 'text' : 'password'}
            label={t('auth.passwordMin')}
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
          label={t('auth.confirmPassword')}
          placeholder="••••••••"
          value={passwordConfirmation}
          onChange={(e) => setPasswordConfirmation(e.target.value)}
          error={fieldErrors.password_confirmation}
          required
        />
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
            setFieldErrors((prev) => ({ ...prev, turnstile: t('auth.turnstileRegErr') }));
          }}
        />
        {fieldErrors.turnstile && (
          <p className="text-xs text-red-400 text-center font-medium mt-1">
            {fieldErrors.turnstile}
          </p>
        )}
      </div>

      {/* Terms & Submit */}
      <div className="pt-2">
        <Button
          type="submit"
          disabled={loading} loading={loading}
          className="w-full py-3 text-sm font-bold shadow-lg shadow-emerald-600/20"
        >
          {loading ? t('auth.creatingAccount') : t('auth.continueToOtp')}
        </Button>
      </div>

      <p className="text-[11px] text-center text-slate-400 leading-relaxed">
        {t('auth.agreeToPrefix')}{' '}
        <Link to="/terms" className="text-emerald-400 hover:underline font-medium">
          {t('auth.termsLinkText')}
        </Link>
        ,{' '}
        <Link to="/privacy" className="text-emerald-400 hover:underline font-medium">
          {t('auth.privacyLinkText')}
        </Link>{' '}
        &{' '}
        <Link to="/anti-fraud" className="text-emerald-400 hover:underline font-medium">
          {t('auth.antiFraudLinkText')}
        </Link>
        .
      </p>

      {onSwitchToLogin && (
        <div className="pt-2 border-t border-slate-800 text-center text-xs text-slate-400">
          {t('auth.haveAccount')}{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-emerald-400 font-bold hover:underline ml-1"
          >
            {t('common.signIn')}
          </button>
        </div>
      )}
    </form>
  );
}

