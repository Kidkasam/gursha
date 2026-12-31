import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { register } from 'node:module';

register('./helpers/jsx-loader.mjs', import.meta.url);

import { formatETB } from '../src/shared/utils/formatETB.js';
import {
  formatDate,
  formatMonthYear,
  formatChartLabel,
} from '../src/shared/utils/formatDate.js';
import {
  normalizeRole,
  getHomeRouteForRole,
  isPathAllowedForRole,
} from '../src/shared/utils/roleRouting.js';
import { isChunkLoadError } from '../src/shared/utils/chunkRecovery.js';
import { resolveSafeExternalUrl } from '../src/shared/utils/safeUrl.js';

const { resolveWalletPageNavigation } = await import(
  '../src/modules/ledger-wallet/hooks/useWallet.js'
);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, '../src');

test('formatETB formats English and Amharic currency values cleanly', () => {
  assert.equal(formatETB(150.5, 'en'), '150.50 ETB');
  assert.equal(formatETB(150.5, 'am'), '150.50 ብር');
  assert.equal(formatETB(undefined, 'en'), '0.00 ETB');
});

test('roleRouting enforces strict actor separation', () => {
  assert.equal(normalizeRole('ADVERTISER'), 'advertiser');
  assert.equal(normalizeRole('unknown'), 'viewer');
  assert.equal(getHomeRouteForRole('admin'), '/admin');
  assert.equal(getHomeRouteForRole('advertiser'), '/advertiser');
  assert.equal(getHomeRouteForRole('viewer'), '/feed');

  assert.equal(isPathAllowedForRole('/admin/payouts', 'viewer'), false);
  assert.equal(isPathAllowedForRole('/advertiser', 'viewer'), false);
  assert.equal(isPathAllowedForRole('/feed', 'viewer'), true);
  assert.equal(isPathAllowedForRole('/admin/payouts', 'admin'), true);
});

test('isChunkLoadError identifies stale dynamic import errors', () => {
  assert.equal(
    isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /assets/Foo.js')),
    true
  );
  assert.equal(isChunkLoadError(new Error('Network timeout')), false);
});

test('auth modules do not store bearer tokens in localStorage', () => {
  const checkedFiles = [
    path.join(srcRoot, 'shared/utils/apiClient.js'),
    path.join(srcRoot, 'modules/auth-identity/hooks/useAuth.js'),
    path.join(srcRoot, 'modules/auth-identity/api/authApi.js'),
  ];

  for (const file of checkedFiles) {
    const code = fs.readFileSync(file, 'utf8');
    assert.equal(
      code.includes("localStorage.setItem('gursha_token'"),
      false,
      `${path.basename(file)} must not write gursha_token to localStorage`
    );
  }
});

test('ContactUsSection posts real tickets to API instead of faking client codes', () => {
  const contactCode = fs.readFileSync(path.join(srcRoot, 'shared/ui/ContactUsSection.jsx'), 'utf8');
  assert.equal(contactCode.includes('submitSupportTicketApi'), true);
  assert.equal(contactCode.includes('Math.random()'), false);
});

test('App registers recovery, verification, admin operations, and legal policy routes', () => {
  const appCode = fs.readFileSync(path.join(srcRoot, 'App.jsx'), 'utf8');
  for (const route of [
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/admin/users',
    '/admin/tickets',
    '/admin/audit-logs',
    '/terms',
    '/privacy',
    '/anti-fraud',
  ]) {
    assert.equal(appCode.includes(`path="${route}"`), true, `Missing route ${route} in App.jsx`);
  }
});

test('auth and support forms do not bypass Turnstile verification in dev mode', () => {
  const guardedForms = [
    path.join(srcRoot, 'modules/auth-identity/components/LoginForm.jsx'),
    path.join(srcRoot, 'modules/auth-identity/components/RegisterForm.jsx'),
    path.join(srcRoot, 'modules/auth-identity/pages/ForgotPasswordPage.jsx'),
    path.join(srcRoot, 'shared/ui/ContactUsSection.jsx'),
  ];

  for (const file of guardedForms) {
    const code = fs.readFileSync(file, 'utf8');
    assert.equal(
      code.includes('dev-turnstile-token'),
      false,
      `${path.basename(file)} must not inject a synthetic dev Turnstile bypass token`
    );
  }
});

test('FeedPage opens full-screen watch theater by default instead of half-screen drawer', () => {
  const feedCode = fs.readFileSync(
    path.join(srcRoot, 'modules/campaign-media/pages/FeedPage.jsx'),
    'utf8'
  );
  assert.equal(feedCode.includes('/watch/${campaign.id}'), true);
  assert.equal(feedCode.includes('<QuestDrawer'), false);
});

test('formatDate, formatMonthYear, and formatChartLabel use Ethiopian calendar months in Amharic', () => {
  // Dec 17, 2026 = Tahsass 8, 2019 EC
  assert.equal(formatDate('2026-12-17', 'am'), 'ታኅ 8, 2019');
  assert.equal(formatDate('2026-12-17', 'am', { month: 'long' }), 'ታኅሣሥ 8, 2019');
  assert.equal(formatMonthYear('2026-12-17', 'am'), 'ታኅ 2019');
  assert.equal(formatMonthYear('2026-12-17', 'am', { month: 'long' }), 'ታኅሣሥ 2019');
  assert.equal(formatDate('2026-12-17', 'en'), 'Dec 17, 2026');

  // Sept 11, 2026 = Meskerem 1, 2019 EC; Nov 15, 2026 = Hidar 6, 2019 EC
  assert.equal(formatDate('2026-09-11', 'am'), 'መስክ 1, 2019');
  assert.equal(formatDate('2026-09-11', 'am', { month: 'long' }), 'መስከረም 1, 2019');
  assert.equal(formatDate('2026-11-15', 'am'), 'ኅዳር 6, 2019');

  // Ensure Gregorian Amharic transliterations never appear
  assert.equal(formatDate('2026-11-17', 'am').includes('ኖቬም'), false);
  assert.equal(formatDate('2026-12-17', 'am').includes('ዲሴም'), false);

  // Chart labels in Amharic vs English
  assert.equal(formatChartLabel({ label: 'Now', is_now: true }, 'am'), 'አሁን');
  assert.equal(formatChartLabel({ label: 'Now', is_now: true }, 'en'), 'Now');
  assert.equal(
    formatChartLabel({ label: 'Dec 17', date: '2026-12-17', is_now: false }, 'am'),
    'ታኅ 8'
  );
  assert.equal(
    formatChartLabel({ label: 'Dec 17', date: '2026-12-17', is_now: false }, 'en'),
    'Dec 17'
  );

  // ProfileSettingsPage delegates joined date to formatMonthYear instead of raw am-ET
  const profileCode = fs.readFileSync(
    path.join(srcRoot, 'modules/auth-identity/pages/ProfileSettingsPage.jsx'),
    'utf8'
  );
  assert.equal(profileCode.includes('am-ET'), false);
  assert.equal(profileCode.includes('formatMonthYear'), true);
});

test('LandingPage uses scroll-linked progress badges, TiltCard hero, ScrollReveal lines, and CSS Grid FAQ accordion', () => {
  const landingCode = fs.readFileSync(
    path.join(srcRoot, 'shared/pages/LandingPage.jsx'),
    'utf8'
  );
  assert.equal(landingCode.includes('step1Scale'), true);
  assert.equal(landingCode.includes('step2Scale'), true);
  assert.equal(landingCode.includes('step3Scale'), true);
  assert.equal(landingCode.includes('<TiltCard'), true);
  assert.equal(landingCode.includes('t-stagger-line'), true);
  assert.equal(landingCode.includes('t-acc-panel'), true);
  assert.equal(landingCode.includes('scaleX: scrollYProgress'), true);
});

test('AdvertiserDashboard and AdminOperationsPage support Chapa payment verification flows cleanly', () => {
  const advCode = fs.readFileSync(
    path.join(srcRoot, 'modules/analytics-reporting/pages/AdvertiserDashboard.jsx'),
    'utf8'
  );
  const adminOpsCode = fs.readFileSync(
    path.join(srcRoot, 'modules/analytics-reporting/pages/AdminOperationsPage.jsx'),
    'utf8'
  );
  assert.equal(advCode.includes('checkPendingChapaDeposits'), true);
  assert.equal(advCode.includes('verifyChapaBtn'), true);
  assert.equal(adminOpsCode.includes('verifyChapaBtn'), true);
});

test('resolveSafeExternalUrl allows only https URLs, safe relative paths, and matching same-origin URLs', () => {
  assert.equal(
    resolveSafeExternalUrl('https://checkout.chapa.co/checkout/payment/abc'),
    'https://checkout.chapa.co/checkout/payment/abc'
  );
  assert.equal(resolveSafeExternalUrl('/advertiser?mock_checkout=1'), '/advertiser?mock_checkout=1');
  assert.equal(
    resolveSafeExternalUrl('http://localhost:5180/advertiser?mock_checkout=1', 'http://localhost:5180'),
    'http://localhost:5180/advertiser?mock_checkout=1'
  );

  assert.equal(resolveSafeExternalUrl('javascript:alert(1)'), null);
  assert.equal(resolveSafeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(resolveSafeExternalUrl('//evil.example/phish'), null);
  assert.equal(resolveSafeExternalUrl('/\\evil.example/phish'), null);
  assert.equal(resolveSafeExternalUrl('http://evil.example/phish', 'http://localhost:5180'), null);
});

test('useWallet navigation avoids duplicate fetch when moving to a new page', () => {
  assert.deepEqual(resolveWalletPageNavigation(2, 1, 5), {
    safePage: 2,
    shouldDirectRefetch: false,
  });
  assert.deepEqual(resolveWalletPageNavigation(2, 2, 5), {
    safePage: 2,
    shouldDirectRefetch: true,
  });
  assert.deepEqual(resolveWalletPageNavigation(99, 1, 5), {
    safePage: 5,
    shouldDirectRefetch: false,
  });

  const hookSource = fs
    .readFileSync(path.join(srcRoot, 'modules/ledger-wallet/hooks/useWallet.js'), 'utf8')
    .replace(/\r\n/g, '\n');
  // Ensure refetch has an empty dependency array and changing page relies only on effect trigger
  assert.equal(hookSource.includes('}, []);'), true);
  assert.equal(hookSource.includes('setPage(safePage);\n      return Promise.resolve();'), true);

  const walletApiSource = fs.readFileSync(
    path.join(srcRoot, 'modules/ledger-wallet/api/walletApi.js'),
    'utf8'
  );
  assert.equal(walletApiSource.includes('inFlightWalletRequests'), true);
  assert.equal(walletApiSource.includes('inFlightWalletRequests.delete(safePage)'), true);
});

test('AuthenticatedLayout, FeedPage, and ProfileSettingsPage preserve mobile header and scroll clearance', () => {
  const layoutSource = fs.readFileSync(
    path.join(srcRoot, 'shared/layouts/AuthenticatedLayout.jsx'),
    'utf8'
  );
  const feedSource = fs.readFileSync(
    path.join(srcRoot, 'modules/campaign-media/pages/FeedPage.jsx'),
    'utf8'
  );
  const profileSource = fs.readFileSync(
    path.join(srcRoot, 'modules/auth-identity/pages/ProfileSettingsPage.jsx'),
    'utf8'
  );

  // Icon-only brand mark below sm prevents header overlap with LanguageToggle and balance badge
  assert.equal(layoutSource.includes('showWordmark={false} className="sm:hidden"'), true);
  assert.equal(layoutSource.includes('aria-label="Gursha"'), true);
  // Explicit sm:pb-28 prevents sm:p-6 from overriding bottom-nav clearance at 640px-1023px
  assert.equal(layoutSource.includes('p-4 pb-24 sm:p-6 sm:pb-28 lg:p-8 lg:pb-12'), true);
  // Feed gate progress row needs horizontal gap and wrapping on narrow viewports
  assert.equal(feedSource.includes('flex-wrap items-center justify-between gap-x-3 gap-y-1'), true);
  // KYB anchor target clears the 64px sticky top bar
  assert.equal(profileSource.includes('scroll-mt-24'), true);
});
