/**
 * Central actor/role routing utilities for Gursha.
 * Keeps guest, viewer, advertiser, and admin workspaces strictly separated.
 */

export function normalizeRole(userOrRole) {
  const raw =
    typeof userOrRole === 'string'
      ? userOrRole
      : userOrRole?.role || 'viewer';
  const role = String(raw).toLowerCase();
  if (role === 'admin' || role === 'advertiser' || role === 'viewer') {
    return role;
  }
  return 'viewer';
}

export function getHomeRouteForRole(userOrRole) {
  const role = normalizeRole(userOrRole);
  if (role === 'admin') return '/admin';
  if (role === 'advertiser') return '/advertiser';
  return '/feed';
}

export function getPortalLabelForRole(userOrRole) {
  const role = normalizeRole(userOrRole);
  if (role === 'admin') return 'Control Room';
  if (role === 'advertiser') return 'Campaign Portal';
  return 'Quest Offerwall';
}

export function getRoleDisplayTitle(userOrRole) {
  const role = normalizeRole(userOrRole);
  if (role === 'admin') return 'Platform Admin';
  if (role === 'advertiser') return 'Brand Advertiser';
  return 'Verified Viewer';
}

export function isPathAllowedForRole(pathname, userOrRole) {
  if (!pathname) return false;
  const role = normalizeRole(userOrRole);

  if (pathname.startsWith('/admin')) return role === 'admin';
  if (pathname.startsWith('/advertiser')) return role === 'advertiser' || role === 'admin';
  if (
    pathname.startsWith('/feed') ||
    pathname.startsWith('/watch') ||
    pathname.startsWith('/session') ||
    pathname.startsWith('/wallet')
  ) {
    return role === 'viewer';
  }
  if (pathname.startsWith('/settings')) return true;

  return false;
}
