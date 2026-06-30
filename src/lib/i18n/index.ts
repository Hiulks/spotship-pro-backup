import { en, type LocaleDict } from "./locales/en";
import { es } from "./locales/es";
import { pt } from "./locales/pt";

export type Locale = "en" | "es" | "pt";

export const locales: Record<Locale, LocaleDict> = { en, es, pt };

export const LOCALE_STORAGE_KEY = "flonkstack_locale";

export function getNested(obj: Record<string, unknown>, path: string): string {
  const parts = path.split(".");
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur == null || typeof cur !== "object") return path;
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur === "string" ? cur : path;
}

export function translate(locale: Locale, key: string): string {
  return getNested(locales[locale] as unknown as Record<string, unknown>, key);
}
