import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CARD_THEMES } from "@/components/dashboard/cardThemes";
import { EducationIcon } from "@/components/icons/EducationIcon";
import { FinanceIcon } from "@/components/icons/FinanceIcon";
import { ResearchIcon } from "@/components/icons";
import { SportsIcon } from "@/components/icons/SportsIcon";
import { HeadlineTrend } from "@/components/overview/HeadlineTrend";
import type { SectionSummary } from "@/features/overview/view";
import { useT } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";

const ICONS = {
  education: EducationIcon,
  research: ResearchIcon,
  culture: SportsIcon,
  finance: FinanceIcon,
};

/**
 * Three headline figures of one activity page, each with its yearly chart; on screen the rest of
 * the card links to that page.
 */
export function SectionSummaryCard({
  section,
  presentation = false,
}: {
  section: SectionSummary;
  /** Slideshow: larger text and no link, so a click cannot leave the presentation. */
  presentation?: boolean;
}) {
  const t = useT();
  const theme = CARD_THEMES[section.accent];
  const Icon = ICONS[section.id];
  const className = cn("flex flex-col rounded-2xl border p-4 shadow-card", !presentation && "max-sm:p-3", theme.surface);

  const header = (
    <span className="flex items-center gap-2.5">
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl max-sm:h-8 max-sm:w-8", theme.chip)}>
        <Icon className="h-5 w-5" />
      </span>
      <span className={cn("font-bold leading-tight text-slate-900", presentation ? "text-lg" : "text-sm sm:text-base")}>
        {section.title}
      </span>
    </span>
  );

  const body = (
    <>
      {presentation ? (
        header
      ) : (
        <div className="flex items-center justify-between gap-2">
          {header}
          {/* The link covers the whole card through its ::after box (the card is its positioned parent). */}
          <Link
            href={section.href}
            aria-label={`${section.title}: ${t("Batafsil")}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAEDFB] text-[#3A4FC4] after:absolute after:inset-0 after:rounded-2xl focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary"
          >
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      )}
      <dl className={cn("flex-1 divide-y divide-slate-200/70", presentation ? "mt-2 flex flex-col" : "mt-2 sm:mt-3")}>
        {section.rows.map((row) => (
          <div
            key={row.label}
            className={cn("flex justify-between gap-2", presentation ? "flex-1 items-center py-1" : "items-baseline py-1 sm:py-1.5")}
          >
            <dt className={cn("min-w-0 flex-1 font-medium leading-tight text-slate-600", presentation ? "text-[15px]" : "text-xs")}>
              {row.label}
            </dt>
            {!presentation && (
              // Above the stretched link, so pressing the chart does not leave the page.
              <dd className="relative z-10 self-center">
                <HeadlineTrend chart={row.trend} compact />
              </dd>
            )}
            <dd className={cn("whitespace-nowrap font-bold tabular-nums text-slate-900", presentation ? "text-[22px]" : "min-w-[6.5rem] text-right text-sm sm:min-w-[7.25rem] sm:text-base")}>
              {row.value} <span className="text-xs font-semibold text-slate-500">{row.unit}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );

  if (presentation) return <article className={className}>{body}</article>;

  return (
    <article
      className={cn(className, "group relative transition-shadow hover:shadow-cardHover", theme.hover)}
    >
      {body}
    </article>
  );
}
