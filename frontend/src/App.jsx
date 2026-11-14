import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AuthenticatedLayout, GuestLayout } from '@/shared/layouts';
import { LoginPage, RegisterPage, ProfileSettingsPage, AuthProvider, useAuth } from '@/modules/auth-identity';
import { FeedPage } from '@/modules/campaign-media';
import { PlaybackSessionPage } from '@/modules/anti-cheat-quiz';
import { WalletPage } from '@/modules/ledger-wallet';
import { AdvertiserDashboard, AdminDashboard } from '@/modules/analytics-reporting';
import { PayoutQueuePage } from '@/modules/payout-disbursement';
import { ToastProvider, useToast } from '@/shared/hooks';
import { ErrorBoundary } from '@/shared/ui';
import { NotFoundPage } from '@/shared/pages';

/**
 * Route guard that redirects unauthenticated users to /login,
 * saving current location so they can be returned after sign-in.
 */
function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

/**
 * Route guard for guest-only pages (/login, /register).
 * Redirects already-authenticated users to their intended destination or /feed.
 */
function RequireGuest({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    const destination = location.state?.from?.pathname || '/feed';
    return <Navigate to={destination} replace />;
  }

  return children;
}

/**
 * Role-based access control guard for advertiser / admin sections.
 */
function RequireRole({ allowedRoles = [], fallback = '/feed', children }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userRole = user?.role || 'viewer';
  const isAllowed = allowedRoles.includes(userRole);

  React.useEffect(() => {
    if (!isAllowed) {
      showToast('Access denied: You do not have permission to access that area.', 'error');
    }
  }, [isAllowed, showToast]);

  if (!isAllowed) {
    return <Navigate to={fallback} replace />;
  }

  return children;
}

function AppRoutes() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout(() => {
      showToast('You have been signed out successfully.', 'info');
      navigate('/login');
    });
  };

  const handleLoginSuccess = (data) => {
    const name = data?.data?.name || user?.name || 'Viewer';
    showToast(`Welcome back, ${name}! Logged in successfully.`, 'success');
    const destination = location.state?.from?.pathname || '/feed';
    navigate(destination, { replace: true });
  };

  const handleRegisterSuccess = () => {
    showToast('Phone verified! Welcome to Gursha.', 'success');
    navigate('/feed', { replace: true });
  };

  return (
    <Routes>
      {/* ========================================================
          PUBLIC / GUEST AUTHENTICATION ROUTES
          ======================================================== */}
      <Route
        path="/login"
        element={
          <RequireGuest>
            <GuestLayout>
              <LoginPage
                onSuccess={handleLoginSuccess}
                onSwitchToRegister={() => navigate('/register')}
              />
            </GuestLayout>
          </RequireGuest>
        }
      />
      <Route
        path="/register"
        element={
          <RequireGuest>
            <GuestLayout>
              <RegisterPage
                onSuccess={handleRegisterSuccess}
                onSwitchToLogin={() => navigate('/login')}
              />
            </GuestLayout>
          </RequireGuest>
        }
      />

      {/* ========================================================
          PROTECTED VIEWER ROUTES
          ======================================================== */}
      <Route
        path="/"
        element={
          <RequireAuth>
            <Navigate to="/feed" replace />
          </RequireAuth>
        }
      />
      <Route
        path="/feed"
        element={
          <RequireAuth>
            <AuthenticatedLayout user={user} onLogout={handleLogout}>
              <FeedPage />
            </AuthenticatedLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/watch/:campaignId"
        element={
          <RequireAuth>
            <AuthenticatedLayout user={user} onLogout={handleLogout}>
              <PlaybackSessionPage />
            </AuthenticatedLayout>
          </RequireAuth>
        }
      />
      {/* Backward-compatible alias for /session/:campaignId */}
      <Route
        path="/session/:campaignId"
        element={
          <RequireAuth>
            <AuthenticatedLayout user={user} onLogout={handleLogout}>
              <PlaybackSessionPage />
            </AuthenticatedLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/wallet"
        element={
          <RequireAuth>
            <AuthenticatedLayout user={user} onLogout={handleLogout}>
              <WalletPage />
            </AuthenticatedLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/settings"
        element={
          <RequireAuth>
            <AuthenticatedLayout user={user} onLogout={handleLogout}>
              <ProfileSettingsPage />
            </AuthenticatedLayout>
          </RequireAuth>
        }
      />

      {/* ========================================================
          ADVERTISER PORTAL (Advertisers & Admins)
          ======================================================== */}
      <Route
        path="/advertiser"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['advertiser', 'admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <AdvertiserDashboard />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />

      {/* ========================================================
          ADMIN PORTAL & OPERATIONS (Platform Admins only)
          ======================================================== */}
      <Route
        path="/admin"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <AdminDashboard />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/admin/payouts"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <PayoutQueuePage />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />

      {/* ========================================================
          CATCH-ALL / 404 ROUTE
          ======================================================== */}
      <Route
        path="*"
        element={
          <RequireAuth>
            <AuthenticatedLayout user={user} onLogout={handleLogout}>
              <NotFoundPage />
            </AuthenticatedLayout>
          </RequireAuth>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
