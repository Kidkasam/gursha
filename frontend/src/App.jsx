import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthenticatedLayout, GuestLayout } from '@/shared/layouts';
import { LoginPage, RegisterPage, ProfileSettingsPage, AuthProvider, useAuth } from '@/modules/auth-identity';
import { FeedPage } from '@/modules/campaign-media';
import { PlaybackSessionPage } from '@/modules/anti-cheat-quiz';
import { WalletPage } from '@/modules/ledger-wallet';
import { AdvertiserDashboard, AdminDashboard } from '@/modules/analytics-reporting';
import { PayoutQueuePage } from '@/modules/payout-disbursement';
import { ToastProvider, useToast } from '@/shared/hooks';

function AppRoutes() {
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout(() => {
      showToast('You have been signed out successfully.', 'info');
      navigate('/login');
    });
  };

  // Unauthenticated routes (Guest layout)
  if (!isAuthenticated) {
    return (
      <GuestLayout>
        <Routes>
          <Route
            path="/login"
            element={
              <LoginPage
                onSuccess={(data) => {
                  const name = data?.data?.name || user?.name || 'Viewer';
                  showToast(`Welcome back, ${name}! Logged in successfully.`, 'success');
                  navigate('/feed');
                }}
                onSwitchToRegister={() => navigate('/register')}
              />
            }
          />
          <Route
            path="/register"
            element={
              <RegisterPage
                onSuccess={() => {
                  showToast('Phone verified! Welcome to Gursha.', 'success');
                  navigate('/feed');
                }}
                onSwitchToLogin={() => navigate('/login')}
              />
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </GuestLayout>
    );
  }

  // Authenticated routes
  return (
    <AuthenticatedLayout user={user} onLogout={handleLogout}>
      <Routes>
        <Route path="/feed" element={<FeedPage />} />
        <Route path="/watch/:campaignId" element={<PlaybackSessionPage />} />
        <Route path="/session/:campaignId" element={<PlaybackSessionPage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/settings" element={<ProfileSettingsPage />} />
        <Route path="/advertiser" element={<AdvertiserDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/payouts" element={<PayoutQueuePage />} />
        <Route path="/" element={<Navigate to="/feed" replace />} />
        <Route path="/login" element={<Navigate to="/feed" replace />} />
        <Route path="/register" element={<Navigate to="/feed" replace />} />
        <Route path="*" element={<Navigate to="/feed" replace />} />
      </Routes>
    </AuthenticatedLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
