"use client";

import { useLocale } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Languages } from "lucide-react";

const options: { code: Locale; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "es", label: "ES" },
  { code: "pt", label: "PT" },
];

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useLocale();

  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-lg border border-border bg-background/60 p-1",
        compact && "w-full justify-center"
      )}
      role="group"
      aria-label="Language"
      title={t("lang.en")}
    >
      {!compact && <Languages className="mx-1 h-3.5 w-3.5 text-muted-foreground" />}
      {options.map(({ code, label }) => (
        <button
          key={code}
          type="button"
          onClick={() => setLocale(code)}
          className={cn(
            "rounded-md px-2 py-1 text-[11px] font-semibold transition-colors",
            locale === code
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
