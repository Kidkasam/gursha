import React, { useState } from 'react';
import { AuthenticatedLayout, GuestLayout, AdminLayout } from '@/shared/layouts';
import { LoginPage, RegisterPage, ProfileSettingsPage } from '@/modules/auth-identity';
import { FeedPage } from '@/modules/campaign-media';
import { WalletPage } from '@/modules/ledger-wallet';
import { AdvertiserDashboard, AdminDashboard } from '@/modules/analytics-reporting';

export default function App() {
  const [currentRoute, setCurrentRoute] = useState('feed');

  return (
    <AuthenticatedLayout>
      {/* Route matching container */}
      {currentRoute === 'feed' && <FeedPage />}
      {currentRoute === 'wallet' && <WalletPage />}
      {currentRoute === 'login' && <LoginPage />}
      {currentRoute === 'register' && <RegisterPage />}
      {currentRoute === 'settings' && <ProfileSettingsPage />}
      {currentRoute === 'advertiser' && <AdvertiserDashboard />}
      {currentRoute === 'admin' && <AdminDashboard />}
    </AuthenticatedLayout>
  );
}
