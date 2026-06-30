"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { LOCALE_STORAGE_KEY, type Locale, translate } from "./index";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return "en";
  const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
  if (stored === "es" || stored === "pt" || stored === "en") return stored;
  const browser = navigator.language.toLowerCase();
  if (browser.startsWith("es")) return "es";
  if (browser.startsWith("pt")) return "pt";
  return "en";
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLocaleState(readStoredLocale());
    setReady(true);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    localStorage.setItem(LOCALE_STORAGE_KEY, next);
    document.documentElement.lang = next === "es" ? "es-419" : next === "pt" ? "pt-BR" : "en";
  }, []);

  useEffect(() => {
    if (ready) {
      document.documentElement.lang = locale === "es" ? "es-419" : locale === "pt" ? "pt-BR" : "en";
    }
  }, [locale, ready]);

  const t = useCallback((key: string) => translate(locale, key), [locale]);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
