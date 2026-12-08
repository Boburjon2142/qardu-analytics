"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { ActivityChartCard } from "@/components/activity/ActivityChartCard";
import type { SubMetricItem } from "@/components/dashboard/StatCard";
import type { ActivityChart } from "@/features/activity/types";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface StatDetail {
  title: string;
  value: number;
  unit: string;
  /** Short remark shown next to the value, e.g. the year-on-year change. */
  note?: string;
  subMetrics?: SubMetricItem[];
  /** Charts of the same figure; item names are already localized. */
  charts: ActivityChart[];
}

const FOCUSABLE = "button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])";

/**
 * Modal with the details behind one headline card. It only rearranges figures the page already
 * has, so the card and its details cannot disagree.
 */
export function StatDetailDialog({
  detail,
  onClose,
  toolbar,
  children,
}: {
  detail: StatDetail;
  onClose: () => void;
  /** Controls above the charts. */
  toolbar?: React.ReactNode;
  /** Extra content under the charts. */
  children?: React.ReactNode;
}) {
  const t = useT();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Lock page scroll, move focus into the dialog, and restore both on exit.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === panelRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/55 sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="flex max-h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-canvas shadow-2xl outline-none sm:max-h-[90vh] sm:rounded-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t("Batafsil ma'lumot")}
            </p>
            <h2 id={titleId} className="mt-0.5 text-xl font-bold text-slate-900">
              {detail.title}
            </h2>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="text-3xl font-extrabold tabular-nums text-slate-900">
                {formatNumber(detail.value)}
              </span>
              <span className="text-base font-semibold text-slate-500">{detail.unit}</span>
              {detail.note && (
                <span className="rounded bg-[#EDF5F2] px-1.5 py-0.5 text-xs font-semibold text-[#2F7561]">
                  {detail.note}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Yopish")}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-3 overflow-y-auto p-4 sm:p-5">
          {detail.subMetrics && detail.subMetrics.length > 0 && (
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {detail.subMetrics.map((metric) => (
                <div key={metric.label} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <dt className="text-xs font-medium text-slate-500">{metric.label}</dt>
                  <dd className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">{metric.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {toolbar}
          <div className={cn("grid grid-cols-1 gap-3", detail.charts.length > 1 && "lg:grid-cols-2")}>
            {detail.charts.map((chart) => (
              <ActivityChartCard key={chart.title} chart={chart} donutLayout="stacked" />
            ))}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
