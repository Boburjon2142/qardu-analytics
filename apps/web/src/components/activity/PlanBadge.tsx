"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { usePeriodParam, withPeriod } from "@/components/kpi/usePeriodParam";
import type { ActivityPlan } from "@/features/activity/types";
import { useT } from "@/i18n/LanguageProvider";

/** Month-by-month bars in a card's corner; a link to the page with the list behind them. */
export function PlanBadge({ plan, color }: { plan: ActivityPlan; color?: string }) {
  const t = useT();
  const [period] = usePeriodParam();
  const max = Math.max(...plan.months.map((month) => month.count), 1);
  const title = t(plan.title);

  return (
    <Link
      href={withPeriod(plan.path, period)}
      aria-label={`${title}: ${plan.count}`}
      title={title}
      className="flex w-[96px] flex-col gap-0.5 rounded-xl bg-white/80 px-2 py-1 ring-1 ring-slate-200 transition hover:bg-white hover:shadow-card hover:ring-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="flex h-6 items-end gap-[2px]" aria-hidden="true">
        {plan.months.map((month) => (
          <span
            key={month.id}
            className="flex-1 rounded-t-[1px]"
            style={{ height: `${(month.count / max) * 100}%`, backgroundColor: color }}
          />
        ))}
      </span>
      <span className="flex items-center justify-between gap-1">
        <span className="whitespace-nowrap text-[11px] font-bold text-slate-900">
          {t(plan.label)}: {plan.count}
        </span>
        <ArrowRight className="h-3 w-3 shrink-0 text-slate-500" aria-hidden="true" />
      </span>
    </Link>
  );
}
