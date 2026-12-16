import React, { Suspense, lazy } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/modules/auth-identity/hooks/useAuth';
import { ToastProvider, useToast } from '@/shared/hooks';
import ErrorBoundary from '@/shared/ui/ErrorBoundary';
import { LanguageProvider, useTranslation } from '@/shared/i18n';
import { getHomeRouteForRole, isPathAllowedForRole, normalizeRole } from '@/shared/utils';
import { isChunkLoadError, reloadOnceForStaleChunk } from '@/shared/utils/chunkRecovery';

function lazyWithReload(importer) {
  return lazy(() =>
    importer().catch((err) => {
      if (isChunkLoadError(err) && reloadOnceForStaleChunk()) {
        return new Promise(() => {});
      }
      throw err;
    })
  );
}

const AuthenticatedLayout = lazyWithReload(() => import('@/shared/layouts/AuthenticatedLayout'));
const GuestLayout = lazyWithReload(() => import('@/shared/layouts/GuestLayout'));

const LandingPage = lazyWithReload(() => import('@/shared/pages/LandingPage'));
const LegalPolicyPage = lazyWithReload(() => import('@/shared/pages/LegalPolicyPage'));
const NotFoundPage = lazyWithReload(() => import('@/shared/pages/NotFoundPage'));
const LoginPage = lazyWithReload(() => import('@/modules/auth-identity/pages/LoginPage'));
const RegisterPage = lazyWithReload(() => import('@/modules/auth-identity/pages/RegisterPage'));
const ForgotPasswordPage = lazyWithReload(() => import('@/modules/auth-identity/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazyWithReload(() => import('@/modules/auth-identity/pages/ResetPasswordPage'));
const VerifyEmailPage = lazyWithReload(() => import('@/modules/auth-identity/pages/VerifyEmailPage'));
const AdminUsersPage = lazyWithReload(() => import('@/modules/auth-identity/pages/AdminUsersPage'));
const ProfileSettingsPage = lazyWithReload(() => import('@/modules/auth-identity/pages/ProfileSettingsPage'));
const FeedPage = lazyWithReload(() => import('@/modules/campaign-media/pages/FeedPage'));
const PlaybackSessionPage = lazyWithReload(() => import('@/modules/anti-cheat-quiz/pages/PlaybackSessionPage'));
const WalletPage = lazyWithReload(() => import('@/modules/ledger-wallet/pages/WalletPage'));
const AdvertiserDashboard = lazyWithReload(() => import('@/modules/analytics-reporting/pages/AdvertiserDashboard'));
const AdminDashboard = lazyWithReload(() => import('@/modules/analytics-reporting/pages/AdminDashboard'));
const AdminCampaignsPage = lazyWithReload(() => import('@/modules/analytics-reporting/pages/AdminCampaignsPage'));
const AdminOperationsPage = lazyWithReload(() => import('@/modules/analytics-reporting/pages/AdminOperationsPage'));
const PayoutQueuePage = lazyWithReload(() => import('@/modules/payout-disbursement/pages/PayoutQueuePage'));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="min-h-screen bg-[#080a0f] flex items-center justify-center"
    >
      <div className="w-7 h-7 rounded-full border-2 border-emerald-500/25 border-t-emerald-400 animate-spin" />
    </div>
  );
}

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
  const { t } = useTranslation();
  const userRole = normalizeRole(user);
  const fallback = getHomeRouteForRole(userRole);
  const isAllowed = allowedRoles.includes(userRole);

  React.useEffect(() => {
    if (!isAllowed) {
      showToast(t('common.redirectedWorkspace'), 'info');
    }
  }, [isAllowed, showToast, t]);

  if (!isAllowed) {
    return <Navigate to={fallback} replace />;
  }

  return children;
}

function AppRoutes() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout(() => {
      showToast(t('common.signedOutSuccess'), 'info');
      navigate('/login', { replace: true, state: null });
    });
  };

  const handleLoginSuccess = (data) => {
    const loggedUser = data?.data || user;
    const name = loggedUser?.name || t('common.roles.viewer');
    showToast(t('common.welcomeBackToast', { name }), 'success');
    const requested = location.state?.from?.pathname;
    const roleHome = getHomeRouteForRole(loggedUser);
    const destination =
      requested && isPathAllowedForRole(requested, loggedUser) ? requested : roleHome;
    navigate(destination, { replace: true });
  };

  const handleRegisterSuccess = (data) => {
    const registeredUser = data?.data || user;
    showToast(t('common.phoneVerifiedToast'), 'success');
    navigate(getHomeRouteForRole(registeredUser), { replace: true });
  };

  return (
    <Suspense fallback={<RouteLoadingFallback />}>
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
      <Route
        path="/forgot-password"
        element={
          <RequireGuest>
            <GuestLayout>
              <ForgotPasswordPage />
            </GuestLayout>
          </RequireGuest>
        }
      />
      <Route
        path="/reset-password"
        element={
          <RequireGuest>
            <GuestLayout>
              <ResetPasswordPage />
            </GuestLayout>
          </RequireGuest>
        }
      />
      <Route
        path="/verify-email"
        element={
          <GuestLayout>
            <VerifyEmailPage />
          </GuestLayout>
        }
      />
      <Route path="/terms" element={<LegalPolicyPage section="terms" />} />
      <Route path="/privacy" element={<LegalPolicyPage section="privacy" />} />
      <Route path="/anti-fraud" element={<LegalPolicyPage section="anti-fraud" />} />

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
                <AdvertiserDashboard section="overview" />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/advertiser/analytics"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['advertiser', 'admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <AdvertiserDashboard section="analytics" />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/advertiser/reports"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['advertiser', 'admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <AdvertiserDashboard section="reports" />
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
      <Route
        path="/admin/users"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <AdminUsersPage />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/admin/tickets"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <AdminOperationsPage section="tickets" />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/admin/deposits"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <AdminOperationsPage section="deposits" />
              </AuthenticatedLayout>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <RequireAuth>
            <RequireRole allowedRoles={['admin']}>
              <AuthenticatedLayout user={user} onLogout={handleLogout}>
                <AdminOperationsPage section="audit" />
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
    </Suspense>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <LanguageProvider>
          <BrowserRouter>
            <AuthProvider>
              <ToastProvider>
                <AppRoutes />
              </ToastProvider>
            </AuthProvider>
          </BrowserRouter>
        </LanguageProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
