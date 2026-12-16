"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { useT } from "@/i18n/LanguageProvider";

/**
 * The faculties of the registry data with a link to their figures. Names arrive localized.
 */
export function FacultyListCard({
  faculties,
  isLoading,
  isError,
  onRetry,
}: {
  faculties: { id: string; name: string }[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}) {
  const t = useT();

  return (
    <ChartCard
      accent="green"
      className="!px-3.5 !py-2 [@media(max-height:820px)]:!py-1"
      title={t("Fakultetlar")}
      unit={`${faculties.length} ${t("ta")}`}
      isLoading={isLoading}
      isError={isError}
      onRetry={onRetry}
      headerAction={
        <Link
          href="/korsatkichlar/fakultetlar"
          aria-label={`${t("Fakultetlar")}: ${t("Batafsil")}`}
          className="inline-flex min-h-6 items-center gap-1 rounded text-xs font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {t("Batafsil")}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      }
    >
      {/* Two columns while the card spans the page; one in the narrow right column. */}
      <ol className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 xl:grid-cols-1">
        {faculties.map((faculty, i) => (
          <li
            key={faculty.id}
            className="flex gap-2 border-b border-slate-200/70 py-1 text-[13px] font-medium leading-5 text-slate-800 last:border-b-0 max-sm:py-0 [@media(max-height:820px)]:py-0.5"
          >
            <span className="w-4 shrink-0 text-right tabular-nums text-slate-500">{i + 1}.</span>
            <span className="min-w-0">{faculty.name}</span>
          </li>
        ))}
      </ol>
    </ChartCard>
  );
}
