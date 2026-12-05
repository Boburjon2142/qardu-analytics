"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { EN } from "./en";

export type Lang = "uz" | "en";
export type TFunction = (text: string, vars?: Record<string, string | number>) => string;

const STORAGE_KEY = "qardu_lang";
const PAGE_TITLE = "QarshiDU Statistika — Qarshi davlat universitetining statistik-tahliliy portali";

export function translate(lang: Lang, text: string, vars?: Record<string, string | number>): string {
  const template = lang === "en" ? (EN[text] ?? text) : text;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) => String(vars[name] ?? match));
}

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: TFunction;
}

// Without a provider (isolated component tests) everything renders in Uzbek.
const LanguageContext = createContext<LanguageContextValue>({
  lang: "uz",
  setLang: () => {},
  t: (text, vars) => translate("uz", text, vars),
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // The server renders Uzbek; the stored choice is applied after mount to avoid a hydration mismatch.
  const [lang, setState] = useState<Lang>("uz");

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "en") setState("en");
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    // Next.js can re-apply the server-rendered <title> after hydration, so keep watching it.
    const title = translate(lang, PAGE_TITLE);
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const observer = new MutationObserver(apply);
    // documentElement, not head: streamed metadata places <title> inside <body>.
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, t: (text, vars) => translate(lang, text, vars) }),
    [lang, setLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
export const useT = (): TFunction => useContext(LanguageContext).t;
