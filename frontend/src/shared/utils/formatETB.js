export function formatETB(amount, langOverride = null) {
  const val = Number(amount) || 0;
  const activeLang =
    langOverride || (typeof window !== 'undefined' ? localStorage.getItem('gursha_lang') : 'en');
  return `${val.toFixed(2)} ${activeLang === 'am' ? 'ብር' : 'ETB'}`;
}
