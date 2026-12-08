"use client";

import React from "react";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage, type Lang } from "./LanguageProvider";

const OPTIONS: { id: Lang; short: string; name: string }[] = [
  { id: "uz", short: "UZ", name: "O'zbekcha" },
  { id: "en", short: "EN", name: "English" },
];

export function LanguageSwitch() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t("Til")}
      className="no-print flex h-10 shrink-0 items-center gap-1 rounded-xl border border-white/20 bg-white/10 pl-1 pr-1 sm:pl-2.5"
    >
      <Globe className="mr-1.5 hidden h-4 w-4 shrink-0 text-white/80 sm:block" aria-hidden="true" />
      {OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          lang={option.id}
          title={option.name}
          aria-label={option.name}
          aria-pressed={lang === option.id}
          onClick={() => setLang(option.id)}
          className={cn(
            "h-8 min-w-9 rounded-lg px-2.5 text-xs font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-orange",
            lang === option.id ? "bg-white text-brand-navy shadow-sm" : "text-white/85 hover:bg-white/15 hover:text-white"
          )}
        >
          {option.short}
        </button>
      ))}
    </div>
  );
}
