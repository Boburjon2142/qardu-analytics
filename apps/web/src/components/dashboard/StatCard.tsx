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
  dense = false,
}: StatCardProps) {
  const t = useT();
  const colorMap = {
    blue: {
      border: "border-slate-200/90 hover:border-blue-300",
      topBar: "border-t-[3px] border-t-primary",
      bgGradient: "bg-gradient-to-br from-[#D9E4F8] via-[#EBF1FB] to-white",
      iconBg: "bg-[#EEF2F9] text-[#3E5BA1] ring-1 ring-[#DCE4F2]",
      textAccent: "text-blue-600",
      badge: "bg-blue-50 text-blue-700 border-blue-200",
      glow: "hover:shadow-blue-500/10",
    },
    green: {
      border: "border-slate-200/90 hover:border-emerald-300",
      topBar: "border-t-[3px] border-t-[#539883]",
      bgGradient: "bg-gradient-to-br from-[#D0EBE0] via-[#E8F5EF] to-white",
      iconBg: "bg-[#EDF5F2] text-[#2F7561] ring-1 ring-[#D9EAE3]",
      textAccent: "text-emerald-600",
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
      glow: "hover:shadow-emerald-500/10",
    },
    indigo: {
      border: "border-slate-200/90 hover:border-indigo-300",
      topBar: "border-t-[3px] border-t-indigo-600",
      bgGradient: "bg-gradient-to-br from-[#DDDFF5] via-[#EDEEF9] to-white",
      iconBg: "bg-[#F0F0F8] text-[#5C61A2] ring-1 ring-[#E1E2F1]",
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

  const className = cn(
    "group relative rounded-2xl border p-4 shadow-card transition-all duration-200 hover:shadow-cardHover overflow-hidden flex flex-col justify-between gap-1 max-sm:p-3",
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
          <div className={cn(corner && "min-w-0 pr-24 max-sm:pr-20")}>
            <div className="flex flex-wrap items-center gap-2">
              {corner && <Icon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />}
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                {title}
              </span>
              {trendText && (
                <span className="text-[11px] font-semibold text-[#2F7561] bg-[#EDF5F2] px-1.5 py-0.5 rounded-md">
                  {trendText}
                </span>
              )}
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

          {!corner && (
            <div
              className={cn(
                "flex items-center justify-center w-10 h-10 rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-105",
                scheme.iconBg
              )}
            >
              <Icon className="w-5 h-5" />
            </div>
          )}
        </div>

        {subtitle && (
          <p className="mt-2 text-xs text-slate-600 font-medium leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {/* Sub-metrics footer row */}
      {subMetrics && subMetrics.length > 0 && (
        <div
          className={cn(
            "grid grid-cols-3 divide-x divide-slate-200/80 rounded-xl bg-white/70 ring-1 ring-white/80 backdrop-blur-sm text-xs relative z-10",
            dense ? "mt-1 py-1 [@media(max-height:760px)]:mt-0.5 [@media(max-height:760px)]:py-0" : "mt-2 py-1.5 sm:mt-2.5 sm:py-2"
          )}
        >
          {subMetrics.map((sm, idx) => (
            <div key={idx} className="flex flex-col px-2.5 sm:px-4">
              <span className="text-[11px] text-slate-500 font-medium leading-tight">
                {sm.label}
              </span>
              <span className="font-bold text-slate-900 text-[13px] tabular-nums sm:text-sm">
                {sm.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {(onOpen || href) && !dense && (
        <span className="relative z-10 mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary">
          {t("Batafsil")}
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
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
