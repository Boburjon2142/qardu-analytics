import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CARD_THEMES } from "@/components/dashboard/cardThemes";
import { EducationIcon } from "@/components/icons/EducationIcon";
import { FinanceIcon } from "@/components/icons/FinanceIcon";
import { ResearchIcon } from "@/components/icons";
import { SportsIcon } from "@/components/icons/SportsIcon";
import type { SectionSummary } from "@/features/overview/view";
import { useT } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";

const ICONS = {
  education: EducationIcon,
  research: ResearchIcon,
  culture: SportsIcon,
  finance: FinanceIcon,
};

/** Three headline figures of one activity page; on screen the card links to that page. */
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
  const className = cn("flex flex-col rounded-2xl border p-4 shadow-card", theme.surface);

  const body = (
    <>
      <span className="flex items-center gap-2.5">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", theme.chip)}>
          <Icon className="h-5 w-5" />
        </span>
        <span className={cn("font-bold leading-tight text-slate-900", presentation ? "text-lg" : "text-sm")}>
          {section.title}
        </span>
      </span>
      <dl className={cn("flex-1 divide-y divide-slate-200/70", presentation ? "mt-2 flex flex-col" : "mt-3")}>
        {section.rows.map((row) => (
          <div
            key={row.label}
            className={cn("flex justify-between gap-2", presentation ? "flex-1 items-center py-1" : "items-baseline py-1.5")}
          >
            <dt className={cn("min-w-0 font-medium leading-tight text-slate-600", presentation ? "text-[15px]" : "text-xs")}>
              {row.label}
            </dt>
            <dd className={cn("whitespace-nowrap font-bold tabular-nums text-slate-900", presentation ? "text-[22px]" : "text-base")}>
              {row.value} <span className="text-xs font-semibold text-slate-500">{row.unit}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );

  if (presentation) return <article className={className}>{body}</article>;

  return (
    <Link
      href={section.href}
      className={cn(
        className,
        "group transition-shadow hover:shadow-cardHover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        theme.hover
      )}
    >
      {body}
      <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
        {t("Batafsil")}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
