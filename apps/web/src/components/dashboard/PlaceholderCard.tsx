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
        "flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#C3D0EC] bg-white/60 p-6 text-center",
        className
      )}
    >
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E4EDFD] text-primary">
        <Hourglass className="h-8 w-8" aria-hidden="true" />
      </span>
      <h2 className="text-xl font-bold tracking-tight text-slate-900">{t(title)}</h2>
      <p className="max-w-sm text-sm font-medium text-slate-500">{t(note)}</p>
    </div>
  );
}
