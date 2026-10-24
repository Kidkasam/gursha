import React, { useState } from 'react';
import { AuthenticatedLayout, GuestLayout } from '@/shared/layouts';
import { LoginPage, RegisterPage, ProfileSettingsPage } from '@/modules/auth-identity';
import { useAuth } from '@/modules/auth-identity/hooks/useAuth';
import { FeedPage } from '@/modules/campaign-media';
import { WalletPage } from '@/modules/ledger-wallet';
import { AdvertiserDashboard, AdminDashboard } from '@/modules/analytics-reporting';
import { ToastProvider, useToast } from '@/shared/hooks';

function AppContent() {
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [currentRoute, setCurrentRoute] = useState('feed');

  const handleLogout = () => {
    logout(() => {
      showToast('You have been signed out successfully.', 'info');
    });
  };

  // If not authenticated, show Guest Layout (Login or Register)
  if (!isAuthenticated) {
    return (
      <GuestLayout>
        {authMode === 'login' ? (
          <LoginPage
            onSuccess={(data) => {
              const name = data?.data?.name || user?.name || 'Viewer';
              showToast(`Welcome back, ${name}! Logged in successfully.`, 'success');
              setCurrentRoute('feed');
            }}
            onSwitchToRegister={() => setAuthMode('register')}
          />
        ) : (
          <RegisterPage
            onSuccess={() => {
              showToast('Phone verified! Welcome to Gursha.', 'success');
              setCurrentRoute('feed');
            }}
            onSwitchToLogin={() => setAuthMode('login')}
          />
        )}
      </GuestLayout>
    );
  }

  // Authenticated state
  return (
    <AuthenticatedLayout 
      user={user} 
      onLogout={handleLogout} 
      onNavigate={setCurrentRoute}
      currentRoute={currentRoute}
    >
      {currentRoute === 'feed' && <FeedPage />}
      {currentRoute === 'wallet' && <WalletPage />}
      {currentRoute === 'settings' && <ProfileSettingsPage />}
      {currentRoute === 'advertiser' && <AdvertiserDashboard />}
      {currentRoute === 'admin' && <AdminDashboard />}
    </AuthenticatedLayout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
