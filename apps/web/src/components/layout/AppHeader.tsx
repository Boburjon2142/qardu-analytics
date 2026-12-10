"use client";

import { SampleDataNotice } from "./SampleDataNotice";
import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Menu,
  RotateCw,
  Calendar,
  ChevronDown,
  Printer,
  Maximize,
} from "lucide-react";
import { ReportingPeriod } from "@/features/dashboard/types";
import { REPORTING_PERIOD_OPTIONS } from "@/data/mocks/dashboard.mock";
import { useLanguage } from "@/i18n/LanguageProvider";
import { LanguageSwitch } from "@/i18n/LanguageSwitch";

/** Secondary controls on the navy bar: same height, radius and translucent surface. */
const CONTROL =
  "h-10 rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:border-white/40 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white";

interface AppHeaderProps {
  onMobileMenuOpen: () => void;
  period: ReportingPeriod;
  onPeriodChange: (period: ReportingPeriod) => void;
  lastUpdated?: string;
  isRefreshing?: boolean;
  /** Without it the refresh button is not shown. */
  onRefresh?: () => void;
  /** Opens the full-screen presentation of the indicators. */
  onPresent?: () => void;
  presentDisabled?: boolean;
  /** Page heading and last breadcrumb (Uzbek source strings). */
  title?: string;
  breadcrumb?: string;
  /** Shows the "site is in test mode" badge next to the breadcrumb. */
  sampleData?: boolean;
}

export function AppHeader({
  onMobileMenuOpen,
  period,
  onPeriodChange,
  lastUpdated,
  isRefreshing,
  onRefresh,
  onPresent,
  presentDisabled,
  title = "Universitet statistikasi",
  breadcrumb = "Bosh sahifa",
  sampleData = false,
}: AppHeaderProps) {
  const { lang, t } = useLanguage();
  const headerRef = useRef<HTMLElement>(null);
  // The sidebar starts right under the header, whose height varies (badge row, wrapping on phones).
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const publish = () => document.documentElement.style.setProperty("--app-header-h", `${el.offsetHeight}px`);
    publish();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-[60] w-full bg-gradient-to-r from-brand-navy to-brand-navy-light text-white border-b-[3px] border-brand-orange shadow-card transition-all">
      {/* Below 1280px: a thin row above, there is no room beside the title. */}
      {sampleData && (
        <div className="w-full px-4 pt-1.5 sm:px-6 xl:hidden">
          <SampleDataNotice variant="chip" />
        </div>
      )}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between px-4 sm:px-6 py-2.5 gap-3 w-full">
        {/* Left Section: Mobile Toggle & Brand / Title / Breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMobileMenuOpen}
            className="p-2.5 -ml-1.5 rounded-xl text-white/85 hover:text-white hover:bg-white/10 lg:hidden focus:outline-none focus:ring-2 focus:ring-white"
            aria-label={t("Menyuni ochish")}
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label={t("Bosh sahifaga o'tish")}
              title={t("Bosh sahifaga o'tish")}
              className="hidden sm:flex items-center rounded-lg transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <div className="relative w-[84px] h-12 mr-2">
                <Image
                  src={`/assets/logo-${lang === "en" ? "en" : "oz"}-light-text.svg`}
                  alt={t("QarshiDU Logotipi")}
                  fill
                  className="object-contain"
                  priority
                />
              </div>
            </Link>

            <div className="sm:border-l sm:border-white/30 sm:pl-3.5">
              {/* Breadcrumbs */}
              <nav aria-label={t("Sahifa yo'li")} className="flex items-center gap-1.5 text-xs text-white/85 font-medium sm:whitespace-nowrap">
                <span className="hover:text-white">{t("QarshiDU Statistika")}</span>
                <span className="text-white/40">/</span>
                <span className="text-white font-semibold">{t(breadcrumb)}</span>
              </nav>

              {/* Title */}
              <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight sm:whitespace-nowrap">
                {t(title)}
              </h1>
            </div>

            {/* 1280px and wider: right of the logo and title, as on the statistics panel. */}
            {sampleData && <SampleDataNotice variant="chip" className="ml-1 hidden whitespace-nowrap xl:inline-flex" />}
          </div>
        </div>

        {/* Right Section: Controls, Period Selector, Print, Refresh, Language */}
        <div className="flex w-full items-center justify-end gap-2 sm:w-auto sm:flex-wrap sm:gap-2.5 sm:self-end lg:self-center">
          {/* Last updated indicator (Desktop) */}
          {lastUpdated && (
            <div
              className="hidden 2xl:flex items-center text-xs text-white/80 mr-1 py-1 px-2.5 rounded-lg bg-white/10 border border-white/15"
              title={t("Ma'lumotlar oxirgi marta yangilangan vaqti")}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1.5 animate-pulse" />
              <span>{t(lastUpdated.replace(/\s*\([^)]*\)/, ""))}</span>
            </div>
          )}

          {/* Period Selector */}
          <div className="relative inline-flex min-w-0 flex-1 items-center sm:flex-none">
            <Calendar className="w-4 h-4 text-white/80 absolute left-3 pointer-events-none max-[399px]:hidden" />
            <select
              value={period}
              onChange={(e) => onPeriodChange(e.target.value as ReportingPeriod)}
              className={`${CONTROL} w-full appearance-none pl-9 max-[399px]:pl-3 pr-8 sm:pr-9 text-xs sm:text-sm font-semibold cursor-pointer`}
              aria-label={t("Hisobot davrini tanlash")}
            >
              {REPORTING_PERIOD_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-white text-slate-900">
                  {t(opt.label)}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-white/80 absolute right-2 sm:right-3 pointer-events-none" />
          </div>

          {/* Full-screen presentation */}
          {onPresent && (
            <button
              type="button"
              onClick={onPresent}
              disabled={presentDisabled}
              className="inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-orange text-sm font-semibold text-brand-navy-dark shadow-md shadow-black/20 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 no-print"
              title={t("Ko'rsatkichlarni to'liq ekranda ko'rsatish")}
              aria-label={t("Ko'rsatkichlarni to'liq ekranda ko'rsatish")}
            >
              <Maximize className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t("To'liq ekran")}</span>
            </button>
          )}

          {/* Print / Export Report Button */}
          <button
            type="button"
            onClick={handlePrint}
            className={`${CONTROL} hidden sm:inline-flex items-center gap-2 px-4 text-sm font-semibold no-print`}
            title={t("Hisobotni chop etish yoki fayl sifatida saqlash")}
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>{t("Chop etish")}</span>
          </button>

          {/* Refresh Button */}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className={`${CONTROL} hidden w-10 sm:flex items-center justify-center active:scale-95 disabled:opacity-50 no-print`}
              title={t("Ma'lumotlarni yangilash")}
              aria-label={t("Ma'lumotlarni yangilash")}
            >
              <RotateCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
          )}

          {/* Language Selector */}
          <LanguageSwitch />
        </div>
      </div>
    </header>
  );
}
