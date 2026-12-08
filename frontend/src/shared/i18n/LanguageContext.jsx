import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { translations } from './translations';

const STORAGE_KEY = 'gursha_lang';

const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => key,
  isAmharic: false,
});

function resolveKey(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function interpolate(str, vars) {
  if (typeof str !== 'string' || !vars || typeof vars !== 'object') return str;
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v ?? '')),
    str
  );
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : 'en';
      return saved === 'am' ? 'am' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = useCallback((next) => {
    const valid = next === 'am' ? 'am' : 'en';
    setLangState(valid);
    try {
      localStorage.setItem(STORAGE_KEY, valid);
    } catch {
      // ignore storage failure
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'am' ? 'en' : 'am');
  }, [lang, setLang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.body.classList.toggle('font-amharic', lang === 'am');
      document.title =
        lang === 'am'
          ? 'ጉርሻ • Gursha — የተረጋገጠ የቪዲዮ ሽልማት በብር'
          : 'Gursha • ጉርሻ — Verified Video Rewards in ETB';
    }
  }, [lang]);

  const t = useCallback(
    (key, fallbackOrVars = undefined, maybeVars = undefined) => {
      let fallback;
      let vars;
      if (typeof fallbackOrVars === 'string') {
        fallback = fallbackOrVars;
        vars = maybeVars;
      } else {
        vars = fallbackOrVars;
      }

      const raw =
        resolveKey(translations[lang], key) ??
        resolveKey(translations.en, key) ??
        fallback ??
        key;

      return typeof raw === 'string' ? interpolate(raw, vars) : raw;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        t,
        isAmharic: lang === 'am',
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  return useContext(LanguageContext);
}
