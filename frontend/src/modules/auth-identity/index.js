// ═══ PUBLIC BARREL EXPORT ═══
export { default as LoginForm } from './components/LoginForm';
export { default as RegisterForm } from './components/RegisterForm';
export { default as PhoneOtpInput } from './components/PhoneOtpInput';
export { default as PhoneVerificationPanel } from './components/PhoneVerificationPanel';
export { default as TelegramVerifyPanel } from './components/TelegramVerifyPanel';
export { default as DemographicsForm } from './components/DemographicsForm';

export { default as LoginPage } from './pages/LoginPage';
export { default as RegisterPage } from './pages/RegisterPage';
export { default as ForgotPasswordPage } from './pages/ForgotPasswordPage';
export { default as ResetPasswordPage } from './pages/ResetPasswordPage';
export { default as ProfileSettingsPage } from './pages/ProfileSettingsPage';

export { useAuth, AuthProvider } from './hooks/useAuth';
export { useDeviceFingerprint } from './hooks/useDeviceFingerprint';

export * from './api/authApi';
export * from './types';
