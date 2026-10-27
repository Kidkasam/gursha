// ═══ PUBLIC BARREL EXPORT ═══
export { default as LoginForm } from './components/LoginForm';
export { default as RegisterForm } from './components/RegisterForm';
export { default as PhoneOtpInput } from './components/PhoneOtpInput';
export { default as DemographicsForm } from './components/DemographicsForm';

export { default as LoginPage } from './pages/LoginPage';
export { default as RegisterPage } from './pages/RegisterPage';
export { default as ProfileSettingsPage } from './pages/ProfileSettingsPage';

export { useAuth, AuthProvider } from './hooks/useAuth';
export { useDeviceFingerprint } from './hooks/useDeviceFingerprint';

export * from './api/authApi';
export * from './types';
