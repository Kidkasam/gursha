export const ETHIOPIAN_MONTHS_LONG = [
  'መስከረም',
  'ጥቅምት',
  'ኅዳር',
  'ታኅሣሥ',
  'ጥር',
  'የካቲት',
  'መጋቢት',
  'ሚያዝያ',
  'ግንቦት',
  'ሰኔ',
  'ሐምሌ',
  'ነሐሴ',
  'ጳጉሜን',
];

export const ETHIOPIAN_MONTHS_SHORT = [
  'መስክ',
  'ጥቅም',
  'ኅዳር',
  'ታኅ',
  'ጥር',
  'የካ',
  'መጋ',
  'ሚያ',
  'ግን',
  'ሰኔ',
  'ሐም',
  'ነሐ',
  'ጳጉ',
];

const ADDIS_TIMEZONE = 'Africa/Addis_Ababa';

const ENGLISH_MONTH_ABBR = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function resolveActiveLang(langOverride) {
  if (langOverride) return langOverride;
  if (typeof window !== 'undefined') {
    return localStorage.getItem('gursha_lang') || 'en';
  }
  return 'en';
}

function gregorianToEthiopianFallback(date) {
  // Shift to Africa/Addis_Ababa (UTC+3, no DST) so date boundaries match Ethiopia.
  const eat = new Date(date.getTime() + 3 * 60 * 60 * 1000);
  const gYear = eat.getUTCFullYear();
  const gMonth = eat.getUTCMonth() + 1;
  const gDay = eat.getUTCDate();

  const a = Math.floor((14 - gMonth) / 12);
  const y = gYear + 4800 - a;
  const m = gMonth + 12 * a - 3;
  const jdn =
    gDay +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  const r = (jdn - 1723856) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year = 4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;

  return { year, month, day };
}

export function getEthiopianDateParts(date) {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-ethiopic', {
      timeZone: ADDIS_TIMEZONE,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(date);

    const year = Number(parts.find((p) => p.type === 'year')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);

    if (
      Number.isFinite(year) &&
      Number.isFinite(month) &&
      Number.isFinite(day) &&
      month >= 1 &&
      month <= 13
    ) {
      return { year, month, day };
    }
  } catch {
    // Fallback below if ICU ethiopic calendar is unavailable.
  }

  return gregorianToEthiopianFallback(date);
}

function getEthiopianMonthLabel(monthIndex, style = 'short') {
  const table = style === 'long' ? ETHIOPIAN_MONTHS_LONG : ETHIOPIAN_MONTHS_SHORT;
  return table[monthIndex - 1] || '';
}

export function formatDate(dateString, langOverride = null, options = {}) {
  if (!dateString) return '';
  const date = dateString instanceof Date ? dateString : new Date(dateString);
  if (Number.isNaN(date.getTime())) return String(dateString);

  const activeLang = resolveActiveLang(langOverride);
  const monthStyle = options.month === 'long' ? 'long' : 'short';

  if (activeLang === 'am') {
    const { year, month, day } = getEthiopianDateParts(date);
    return `${getEthiopianMonthLabel(month, monthStyle)} ${day}, ${year}`;
  }

  return date.toLocaleDateString('en-US', {
    timeZone: ADDIS_TIMEZONE,
    year: 'numeric',
    month: monthStyle,
    day: 'numeric',
  });
}

export function formatMonthYear(dateString, langOverride = null, options = {}) {
  if (!dateString) return '';
  const date = dateString instanceof Date ? dateString : new Date(dateString);
  if (Number.isNaN(date.getTime())) return String(dateString);

  const activeLang = resolveActiveLang(langOverride);
  const monthStyle = options.month === 'long' ? 'long' : 'short';

  if (activeLang === 'am') {
    const { year, month } = getEthiopianDateParts(date);
    return `${getEthiopianMonthLabel(month, monthStyle)} ${year}`;
  }

  return date.toLocaleDateString('en-US', {
    timeZone: ADDIS_TIMEZONE,
    year: 'numeric',
    month: monthStyle,
  });
}

export function formatChartLabel(pointOrLabel, langOverride = null) {
  const isObject = pointOrLabel && typeof pointOrLabel === 'object';
  const rawLabel = isObject ? (pointOrLabel.label ?? '') : String(pointOrLabel ?? '');
  const activeLang = resolveActiveLang(langOverride);

  if (activeLang !== 'am') return rawLabel;

  if ((isObject && pointOrLabel.is_now) || rawLabel.trim().toLowerCase() === 'now') {
    return 'አሁን';
  }

  if (isObject && pointOrLabel.date) {
    const date = new Date(pointOrLabel.date);
    if (!Number.isNaN(date.getTime())) {
      const { month, day } = getEthiopianDateParts(date);
      return `${getEthiopianMonthLabel(month, 'short')} ${day}`;
    }
  }

  const match = /^([A-Za-z]{3})\s+(\d{1,2})$/.exec(rawLabel.trim());
  if (match) {
    const gMonth = ENGLISH_MONTH_ABBR[match[1].toLowerCase()];
    const gDay = Number(match[2]);
    if (gMonth !== undefined && gDay >= 1 && gDay <= 31) {
      const now = new Date();
      let gYear = now.getUTCFullYear();
      if (gMonth > now.getUTCMonth() + 1) {
        gYear -= 1;
      }
      const parsed = new Date(Date.UTC(gYear, gMonth, gDay, 12, 0, 0));
      const { month, day } = getEthiopianDateParts(parsed);
      return `${getEthiopianMonthLabel(month, 'short')} ${day}`;
    }
  }

  return rawLabel;
}
