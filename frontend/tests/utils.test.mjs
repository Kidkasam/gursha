import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { formatETB } from '../src/shared/utils/formatETB.js';
import {
  normalizeRole,
  getHomeRouteForRole,
  isPathAllowedForRole,
} from '../src/shared/utils/roleRouting.js';
import { isChunkLoadError } from '../src/shared/utils/chunkRecovery.js';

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
