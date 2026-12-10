"use client";

import React from "react";
import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/LanguageProvider";

interface SampleDataNoticeProps {
  /** "bar": full-width strip above the page; "badge": compact chip (presentation slides). */
  variant?: "bar" | "badge" | "chip";
  className?: string;
}

const MESSAGE =
  "Sayt sinov rejimida ishlab chiqilmoqda.";

/**
 * Marks the dashboard as showing synthetic sample data. Kept visible in print as well, so a
 * screenshot or printout cannot be mistaken for official statistics.
 */
export function SampleDataNotice({ variant = "bar", className }: SampleDataNoticeProps) {
  const t = useT();
  if (variant === "chip") {
    // Sits in the dark page header: shows the message itself, not just a label.
    return (
      <span
        role="note"
        aria-label={t("Sinov ma'lumotlari")}
        className={cn(
          "inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold leading-tight text-amber-900",
          className
        )}
      >
        <FlaskConical className="h-3 w-3 shrink-0" aria-hidden="true" />
        {t(MESSAGE)}
      </span>
    );
  }
  if (variant === "badge") {
    return (
      <span
        role="note"
        title={t(MESSAGE)}
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900",
          className
        )}
      >
        <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
        {t("Sinov ma'lumotlari")}
      </span>
    );
  }

  return (
    <div
      role="note"
      aria-label={t("Sinov ma'lumotlari")}
      className={cn(
        "flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 max-sm:px-3 max-sm:py-1.5 max-sm:text-[11px] max-sm:leading-snug sm:items-center sm:px-6 sm:text-sm",
        className
      )}
    >
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" aria-hidden="true" />
      <p className="min-w-0">
        <strong className="font-semibold">{t("Sinov ma'lumotlari")}.</strong> {t(MESSAGE)}
      </p>
    </div>
  );
}
