export function formatDate(dateString, langOverride = null) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return String(dateString);
  const activeLang =
    langOverride || (typeof window !== 'undefined' ? localStorage.getItem('gursha_lang') : 'en');
  const locale = activeLang === 'am' ? 'am-ET' : 'en-US';
  try {
    return date.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
}
