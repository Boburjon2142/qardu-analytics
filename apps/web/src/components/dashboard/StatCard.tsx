"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, LucideIcon } from "lucide-react";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface SubMetricItem {
  label: string;
  value: string | number;
}

export interface StatCardProps {
  title: string;
  value: number;
  subtitle?: string;
  unit?: string;
  icon: LucideIcon;
  accentColor: "blue" | "green" | "indigo";
  badgeText?: string;
  trendText?: string;
  subMetrics?: SubMetricItem[];
  isLoading?: boolean;
  /** Makes the whole card a button that opens its details. */
  onOpen?: () => void;
  /** Makes the whole card a link to its detail page. */
  href?: string;
  /**
   * A control of its own in the top right corner, in place of the icon (which moves next to the
   * title). It sits beside the card, not inside it, so pressing it does not open the card.
   */
  corner?: React.ReactNode;
  /** The corner holds a chart wide enough to need more room beside it. */
  wideCorner?: boolean;
  /**
   * Tighter spacing and a smaller figure, for cards stacked in a column that has to fit the
   * screen height. The "Batafsil" line is left out: the whole card is still the link.
   */
  dense?: boolean;
}

export function StatCard({
  title,
  value,
  subtitle,
  unit,
  icon: Icon,
  accentColor,
  badgeText,
  trendText,
  subMetrics,
  isLoading = false,
  onOpen,
  href,
  corner,
  wideCorner = false,
  dense = false,
}: StatCardProps) {
  const t = useT();
  const colorMap = {
    blue: {
      border: "",
      topBar: "",
      bgGradient: "",
      iconBg: "",
      textAccent: "text-blue-600",
      badge: "bg-blue-50 text-blue-700 border-blue-200",
      glow: "hover:shadow-blue-500/10",
    },
    green: {
      border: "",
      topBar: "",
      bgGradient: "",
      iconBg: "",
      textAccent: "text-emerald-600",
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
      glow: "hover:shadow-emerald-500/10",
    },
    indigo: {
      border: "",
      topBar: "",
      bgGradient: "",
      iconBg: "",
      textAccent: "text-indigo-600",
      badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
      glow: "hover:shadow-indigo-500/10",
    },
  };

  const scheme = colorMap[accentColor];

  if (isLoading) {
    return (
      <div className="bg-surface rounded-2xl border border-slate-200 p-6 shadow-card animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="h-4 w-28 bg-slate-200 rounded" />
          <div className="w-12 h-12 rounded-xl bg-slate-200" />
        </div>
        <div className="h-8 w-36 bg-slate-200 rounded mb-2" />
        <div className="h-3 w-48 bg-slate-100 rounded" />
      </div>
    );
  }

  // Look of the statistics panel's cards: white, light border, solid indigo icon tile, arrow button.
  const className = cn(
    "group relative rounded-2xl border border-[#E5E7EE] bg-white hover:border-[#C9CDDB] p-4 shadow-card transition-all duration-200 hover:shadow-cardHover overflow-hidden flex flex-col justify-between gap-1 max-sm:p-3",
    corner ? "h-full" : "hover:-translate-y-0.5",
    dense && "!gap-0 !px-3.5 !py-2 [@media(max-height:760px)]:!py-1",
    (onOpen || href) &&
      "cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
    scheme.border,
    scheme.topBar,
    scheme.bgGradient,
    scheme.glow
  );
  const label = `${title}: ${t("Batafsil ma'lumot")}`;

  const content = (
    <>
      <div className="relative z-10">
        <div className="flex items-start justify-between">
          <div className={cn("min-w-0 flex-1", corner && (wideCorner ? "max-sm:pr-20 sm:pr-[184px]" : "pr-24 max-sm:pr-20"))}>
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex shrink-0 items-center justify-center rounded-xl bg-[#3A4FC4] text-white",
                  dense ? "h-9 w-9" : "h-10 w-10"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-sm font-bold leading-tight text-slate-900 sm:text-base">{title}</span>
                  {trendText && (
                    <span className="rounded-md bg-[#EAEDFB] px-1.5 py-0.5 text-[11px] font-semibold text-[#3A4FC4]">
                      {trendText}
                    </span>
                  )}
                </div>
                {subtitle && (
                  <p className="text-xs font-medium leading-snug text-slate-500">{subtitle}</p>
                )}
              </div>
            </div>
            <div className={cn("flex flex-wrap items-baseline gap-x-2", dense ? "mt-0.5" : "mt-1")}>
              <span
                className={cn(
                  "whitespace-nowrap font-extrabold tracking-tight text-slate-900 tabular-nums",
                  dense
                    ? "text-2xl sm:text-3xl [@media(max-height:760px)]:!text-2xl"
                    : "text-2xl sm:text-4xl"
                )}
              >
                {formatNumber(value)}
              </span>
              {unit && (
                <span className="text-sm font-semibold text-slate-400 sm:text-base">{unit}</span>
              )}
              {badgeText && (
                <span
                  className={cn(
                    "px-2 py-0.5 text-[11px] font-bold rounded border",
                    scheme.badge
                  )}
                >
                  {badgeText}
                </span>
              )}
            </div>
          </div>

          {!corner && (onOpen || href) && (
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAEDFB] text-[#3A4FC4] transition-transform duration-200 group-hover:translate-x-0.5"
            >
              <ArrowRight className="h-4 w-4" />
            </span>
          )}
        </div>
      </div>

      {/* Sub-metrics footer row */}
      {subMetrics && subMetrics.length > 0 && (
        <div
          className={cn(
            "grid grid-cols-3 gap-2 border-t border-[#E5E7EE] text-xs relative z-10",
            dense ? "mt-1.5 pt-1.5 [@media(max-height:760px)]:mt-1 [@media(max-height:760px)]:pt-1" : "mt-3 pt-2.5"
          )}
        >
          {subMetrics.map((sm, idx) => (
            <div key={idx} className="flex min-w-0 flex-col">
              <span className="text-[11px] text-slate-500 font-medium leading-tight sm:text-xs">
                {sm.label}
              </span>
              <span className={cn("font-bold text-slate-900 tabular-nums", dense ? "text-sm sm:text-base" : "text-base sm:text-lg")}>
                {sm.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {(onOpen || href) && !dense && (
        <span className="sr-only">{t("Batafsil")}</span>
      )}
    </>
  );

  const withCorner = (card: React.ReactElement) =>
    corner ? (
      <div className="relative">
        {card}
        <div className="absolute right-2 top-2 z-20 sm:right-3 sm:top-3">{corner}</div>
      </div>
    ) : (
      card
    );

  if (href) {
    return withCorner(
      <Link href={href} aria-label={label} className={className}>
        {content}
      </Link>
    );
  }

  return withCorner(
    <div
      {...(onOpen && {
        role: "button",
        tabIndex: 0,
        "aria-haspopup": "dialog" as const,
        "aria-label": label,
        onClick: onOpen,
        onKeyDown: (event: React.KeyboardEvent) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onOpen();
          }
        },
      })}
      className={className}
    >
      {content}
    </div>
  );
}
