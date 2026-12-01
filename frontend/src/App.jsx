import React from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AuthenticatedLayout, GuestLayout } from '@/shared/layouts';
import { LoginPage, RegisterPage, ProfileSettingsPage, AuthProvider, useAuth } from '@/modules/auth-identity';
import { FeedPage } from '@/modules/campaign-media';
import { PlaybackSessionPage } from '@/modules/anti-cheat-quiz';
import { WalletPage } from '@/modules/ledger-wallet';
import { AdvertiserDashboard, AdminDashboard, AdminCampaignsPage } from '@/modules/analytics-reporting';
import { PayoutQueuePage } from '@/modules/payout-disbursement';
import { ToastProvider, useToast } from '@/shared/hooks';
import { ErrorBoundary } from '@/shared/ui';
import { NotFoundPage, LandingPage } from '@/shared/pages';
import { getHomeRouteForRole, isPathAllowedForRole, normalizeRole } from '@/shared/utils';

/**
 * Route guard that redirects unauthenticated users to /login,
 * saving current location so they can be returned after sign-in.
 */
function RequireAuth({ children }) {
  const { isAuthenticated, isLoggingOut } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={isLoggingOut ? null : { from: location }} replace />;
  }

  return children;
}

/**
 * Route guard for guest-only pages (/login, /register).
 * Redirects already-authenticated users to an actor-compatible destination or their role home.
 */
function RequireGuest({ children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    const requested = location.state?.from?.pathname;
    const roleHome = getHomeRouteForRole(user);
    const destination =
      requested && isPathAllowedForRole(requested, user) ? requested : roleHome;
    return <Navigate to={destination} replace />;
  }

  return children;
}

/**
 * Role-based access control guard separating viewer, advertiser, and admin sections.
 */
function RequireRole({ allowedRoles = [], children }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userRole = normalizeRole(user);
  const fallback = getHomeRouteForRole(userRole);
  const isAllowed = allowedRoles.includes(userRole);

  React.useEffect(() => {
    if (!isAllowed) {
      showToast('Redirected to your active workspace.', 'info');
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
      navigate('/login', { replace: true, state: null });
    });
  };

  const handleLoginSuccess = (data) => {
    const loggedUser = data?.data || user;
    const name = loggedUser?.name || 'User';
    showToast(`Welcome back, ${name}! Logged in successfully.`, 'success');
    const requested = location.state?.from?.pathname;
    const roleHome = getHomeRouteForRole(loggedUser);
    const destination =
      requested && isPathAllowedForRole(requested, loggedUser) ? requested : roleHome;
    navigate(destination, { replace: true });
  };

  const handleRegisterSuccess = (data) => {
    const registeredUser = data?.data || user;
    showToast('Phone verified! Welcome to Gursha.', 'success');
    navigate(getHomeRouteForRole(registeredUser), { replace: true });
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
          PUBLIC ROOT / VIEWER EARNING WORKSPACE
          ======================================================== */}
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/feed"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['viewer']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <FeedPage />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/watch/:campaignId"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['viewer']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <PlaybackSessionPage />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />
      {/* Backward-compatible alias for /session/:campaignId */}
      <Route
        path="/session/:campaignId"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['viewer']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <PlaybackSessionPage />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/wallet"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['viewer']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <WalletPage />
              </AuthenticatedLayout>
            </RequireRole>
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
      <Route
        path="/admin/campaigns"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <AdminCampaignsPage />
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
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter>
          <AuthProvider>
            <ToastProvider>
              <AppRoutes />
            </ToastProvider>
          </AuthProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  );
}
