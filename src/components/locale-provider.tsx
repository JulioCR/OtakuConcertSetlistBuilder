"use client";

import { Globe, Music2 } from "lucide-react";
import Link from "next/link";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { UI_COPY } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (typeof UI_COPY)["en"];
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

const STORAGE_KEY = "ocsb_locale";

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "ja") {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  };

  return (
    <LocaleContext.Provider
      value={{
        locale,
        setLocale,
        t: UI_COPY[locale],
      }}
    >
      <div className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-zinc-950/85 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-bold tracking-tight text-white hover:text-pink-300 transition-colors"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-pink-500 to-violet-600 text-white shadow-sm shadow-pink-500/30">
                <Music2 className="h-4 w-4" />
              </span>
              <span className="text-sm sm:text-base">{UI_COPY[locale].brand}</span>
            </Link>

            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="text-xs sm:text-sm text-zinc-300 hover:text-white transition-colors"
              >
                {UI_COPY[locale].navHome}
              </Link>
              <button
                type="button"
                onClick={() => setLocale(locale === "en" ? "ja" : "en")}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Toggle language"
              >
                <Globe className="h-3.5 w-3.5 text-pink-400" />
                <span>{locale === "en" ? "EN / 日本語" : "日本語 / EN"}</span>
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return ctx;
}
