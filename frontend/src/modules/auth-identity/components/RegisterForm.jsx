import React, { useState } from 'react';
import { Button, TextInput, Dropdown, TurnstileWidget, IconEye, IconEyeOff } from '@/shared/ui';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '@/shared/hooks';
import PhoneOtpInput from './PhoneOtpInput';


const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

const CITY_OPTIONS = [
  { value: 'Addis Ababa', label: 'Addis Ababa' },
  { value: 'Hawassa', label: 'Hawassa' },
  { value: 'Adama', label: 'Adama (Nazret)' },
  { value: 'Bahir Dar', label: 'Bahir Dar' },
  { value: 'Dire Dawa', label: 'Dire Dawa' },
  { value: 'Mekelle', label: 'Mekelle' },
  { value: 'Gondar', label: 'Gondar' },
  { value: 'Jimma', label: 'Jimma' },
  { value: 'Other', label: 'Other City' },
];

export default function RegisterForm({ onSuccess, onSwitchToLogin }) {
  const { register, verifyOtp, sendOtpApi, loading } = useAuth();
  const { showToast } = useToast();
  
  // Step state
  const [step, setStep] = useState('profile'); // 'profile' | 'otp'
  
  // Form fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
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

  // Errors & Dev OTP
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [devOtp, setDevOtp] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');

    // Client-side quick checks
    const errs = {};
    if (!firstName.trim()) errs.first_name = 'First name is required';
    if (!lastName.trim()) errs.last_name = 'Last name is required';
    let cleanPhone = phone.trim().replace(/[\s\-\(\)]+/g, '');
    if (cleanPhone.startsWith('+251')) {
      cleanPhone = '0' + cleanPhone.slice(4);
    } else if (cleanPhone.startsWith('251')) {
      cleanPhone = '0' + cleanPhone.slice(3);
    } else if (/^[79]\d{8}$/.test(cleanPhone)) {
      cleanPhone = '0' + cleanPhone;
    }
    if (!cleanPhone) {
      errs.phone = 'Phone number is required';
    } else if (!/^0[79]\d{8}$/.test(cleanPhone)) {
      errs.phone = 'Enter a valid Ethiopian phone number (e.g. 0911223344 or 911223344)';
    }
    if (!birthDate) {
      errs.birth_date = 'Date of birth is required';
    } else {
      const dob = new Date(birthDate);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
      if (age < 18) {
        errs.birth_date = 'You must be at least 18 years old to register';
      }
    }
    if (!gender) errs.gender = 'Please select your gender';
    if (password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (password !== passwordConfirmation) errs.password_confirmation = 'Passwords do not match';
    const effectiveTurnstile = turnstileToken || (import.meta.env.DEV ? 'dev-turnstile-token' : '');
    if (!effectiveTurnstile) errs.turnstile = 'Please complete the Cloudflare security verification';

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`;
      const res = await register({
        name: fullName,
        phone: cleanPhone,
        birth_date: birthDate,
        gender,
        city,
        password,
        password_confirmation: passwordConfirmation,
        turnstile_token: effectiveTurnstile,
      });

      // Capture dev OTP if returned in local environment
      if (res.dev_otp) {
        setDevOtp(res.dev_otp);
      } else {
        // Trigger dev OTP send fallback
        const otpRes = await sendOtpApi(cleanPhone);
        if (otpRes.dev_otp) setDevOtp(otpRes.dev_otp);
      }

      showToast(`Account created! A verification code was sent to ${cleanPhone}`, 'success');
      setStep('otp');
    } catch (err) {
      if (err.response?.data?.errors) {
        const backendErrs = {};
        for (const [k, v] of Object.entries(err.response.data.errors)) {
          backendErrs[k] = Array.isArray(v) ? v[0] : v;
        }
        setFieldErrors(backendErrs);
        showToast('Registration failed. Please check the highlighted fields.', 'error');
      } else {
        const msg = err.response?.data?.message || 'Registration failed. Please check your connection.';
        setGeneralError(msg);
        showToast(msg, 'error');
      }
    }
  };

  const handleVerifyOtp = async (code) => {
    setGeneralError('');
    try {
      await verifyOtp({ phone: phone.trim(), code });
      showToast('Phone verified successfully! Welcome to Gursha.', 'success');
      onSuccess?.();
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired OTP code.';
      setGeneralError(msg);
      showToast(msg, 'error');
    }
  };

  const handleResendOtp = async () => {
    try {
      const res = await sendOtpApi(cleanPhone);
      if (res.dev_otp) {
        setDevOtp(res.dev_otp);
      }
      showToast('A new 6-digit verification code has been sent!', 'info');
    } catch (err) {
      setGeneralError('Could not resend OTP. Please try again.');
      showToast('Failed to resend OTP.', 'error');
    }
  };

  // STEP 2: Phone Verification Screen
  if (step === 'otp') {
    return (
      <div className="flex flex-col gap-6">
        {/* Progress Bar */}
        <div>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-400 mb-2">
            <span>STEP 2 OF 2</span>
            <span className="text-emerald-400 font-bold">100% COMPLETE</span>
          </div>
          <div className="w-full bg-white/[0.06] h-2 rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full w-full transition-all duration-500"></div>
          </div>
        </div>

        <div className="text-center">
          <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-3 text-xl font-black">
            ✓
          </div>
          <h3 className="text-xl font-black text-white">Verify Your Phone Number</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            We sent a 6-digit verification code to{' '}
            <strong className="text-white font-mono text-sm">{phone}</strong>
          </p>
        </div>

        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs rounded-2xl flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center font-bold text-[10px] shrink-0">✓</span>
          <span><strong>Account registered!</strong> Enter the 6-digit code sent to your phone to activate earnings.</span>
        </div>

        {generalError && (
          <div className="p-3 bg-red-950/60 border border-red-500/35 text-red-300 text-xs rounded-2xl text-center">
            {generalError}
          </div>
        )}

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
            &larr; Change phone number or details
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
          <span>STEP 1 OF 2: VIEWER PROFILE</span>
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

      {/* First & Last Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextInput
          label="First Name"
          placeholder="e.g. Abebe"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          error={fieldErrors.first_name || fieldErrors.name}
          required
        />
        <TextInput
          label="Last Name (Father's Name)"
          placeholder="e.g. Bikila"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          error={fieldErrors.last_name}
          required
        />
      </div>

      {/* Ethiopian Phone Number */}
      <div>
        <label className="text-xs font-semibold text-slate-300 block mb-1 uppercase tracking-wider">
          Ethiopian Phone Number <span className="text-emerald-400 font-normal lowercase">(Telebirr / CBE Payouts)</span>
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-xs font-bold border-r pr-2 my-2 border-slate-800 font-mono">
            ET +251
          </div>
          <input
            type="tel"
            placeholder="911223344 or 0911223344"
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

      {/* Demographics Grid: Age Bracket & Gender (Required by Advertisers) */}
      <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Targeting Demographics
          </span>
          <span className="text-[11px] text-emerald-400 font-semibold bg-emerald-950/80 border border-emerald-800/80 px-2 py-0.5 rounded">
            For Ad Matching
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Date of Birth */}
          <TextInput
            type="date"
            label="Date of Birth *"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            error={fieldErrors.birth_date}
          />

          {/* Gender */}
          <Dropdown
            label="Gender *"
            placeholder="Select gender"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            options={GENDER_OPTIONS}
            error={fieldErrors.gender}
          />
        </div>

        {/* City */}
        <Dropdown
          label="Current City / Region"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          options={CITY_OPTIONS}
          error={fieldErrors.city}
        />
      </div>

      {/* Password & Confirmation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <TextInput
            type={showPassword ? 'text' : 'password'}
            label="Password (min 8 chars)"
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
            aria-label={showPassword ? 'Hide password' : 'Show password'}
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
          label="Confirm Password"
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
          {loading ? 'Creating Account...' : 'Continue to Phone Verification →'}
        </Button>
      </div>

      <p className="text-[11px] text-center text-slate-400">
        By registering, you agree to Gursha's Viewer Terms and double-entry reward policy.
      </p>

      {onSwitchToLogin && (
        <div className="pt-2 border-t border-slate-800 text-center text-xs text-slate-400">
          Already have a Gursha account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-emerald-400 font-bold hover:underline ml-1"
          >
            Sign In
          </button>
        </div>
      )}
    </form>
  );
}

