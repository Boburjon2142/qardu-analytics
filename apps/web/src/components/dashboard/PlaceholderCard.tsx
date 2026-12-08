"use client";

import React from "react";
import { Hourglass } from "lucide-react";
import { useT } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";

/** Holds the place of a section whose content or data is not available yet. */
export function PlaceholderCard({
  title,
  note,
  className,
}: {
  /** Uzbek source strings. */
  title: string;
  note: string;
  className?: string;
}) {
  const t = useT();
  return (
    <div
      className={cn(
        "flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#C3D0EC] bg-white/60 p-4 text-center sm:min-h-[220px] sm:gap-3 sm:p-6",
        className
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E4EDFD] text-primary sm:h-16 sm:w-16">
        <Hourglass className="h-5 w-5 sm:h-8 sm:w-8" aria-hidden="true" />
      </span>
      <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-xl">{t(title)}</h2>
      <p className="max-w-sm text-xs font-medium text-slate-500 sm:text-sm">{t(note)}</p>
    </div>
  );
}
