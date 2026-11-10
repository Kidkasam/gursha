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

function ProtectedRoute({ allowedRoles = [], fallback = '/feed', children }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userRole = user?.role || 'viewer';
  const isAllowed = allowedRoles.includes(userRole);

  React.useEffect(() => {
    if (!isAllowed) {
      showToast('Access denied: You do not have permission to view that page.', 'error');
    }
  }, [isAllowed, showToast]);

  if (!isAllowed) {
    return <Navigate to={fallback} replace />;
  }

  return children;
}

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

  // Authenticated routes with role-based guards
  return (
    <AuthenticatedLayout user={user} onLogout={handleLogout}>
      <Routes>
        <Route path="/feed" element={<FeedPage />} />
        <Route path="/watch/:campaignId" element={<PlaybackSessionPage />} />
        <Route path="/session/:campaignId" element={<PlaybackSessionPage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/settings" element={<ProfileSettingsPage />} />

        {/* Advertiser Portal (Advertisers & Admins only) */}
        <Route
          path="/advertiser"
          element={
            <ProtectedRoute allowedRoles={['advertiser', 'admin']}>
              <AdvertiserDashboard />
            </ProtectedRoute>
          }
        />

        {/* Platform Control Room & Payout Queue (Admins only) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/payouts"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <PayoutQueuePage />
            </ProtectedRoute>
          }
        />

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
