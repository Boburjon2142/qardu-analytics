"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  X,
  ExternalLink,
  LogIn,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getPanelUrl } from "@/lib/panel-url";
import { useT } from "@/i18n/LanguageProvider";
import {
  UniversityIcon,
  EducationIcon,
  ResearchIcon,
  SportsIcon,
  FinanceIcon,
  GraduatesIcon,
} from "@/components/icons";
import { LoginDialog } from "./LoginDialog";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  shortcut?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Universitet",
    href: "/",
    icon: UniversityIcon,
    shortcut: "1",
  },
  {
    id: "education",
    label: "O'quv faoliyati",
    href: "/oquv-faoliyati",
    icon: EducationIcon,
    shortcut: "2",
  },
  {
    id: "research",
    label: "Ilmiy faoliyat",
    href: "/ilmiy-faoliyat",
    icon: ResearchIcon,
    shortcut: "3",
  },
  {
    id: "culture-sport",
    label: "Ma'naviy-ma'rifiy va sport",
    href: "/manaviyat-va-sport",
    icon: SportsIcon,
    shortcut: "4",
  },
  {
    id: "finance",
    label: "Moliyaviy faoliyat",
    href: "/moliyaviy-faoliyat",
    icon: FinanceIcon,
    shortcut: "5",
  },
];

const ALUMNI_URL = "https://alumni.qarshidu.uz/";

interface AppSidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

export function AppSidebar({
  mobileOpen,
  onMobileClose,
  collapsed,
  onCollapsedChange,
}: AppSidebarProps) {
  const t = useT();
  const pathname = usePathname() ?? "/";
  const [internalCollapsed, setIsCollapsed] = useState<boolean>(true);
  const isCollapsed = collapsed ?? internalCollapsed;
  const [loginOpen, setLoginOpen] = useState(false);
  const panelUrl = getPanelUrl();

  useEffect(() => {
    const savedState = localStorage.getItem("qardu_sidebar_collapsed");
    if (savedState !== null) {
      setIsCollapsed(savedState === "true");
    }
  }, []);

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    try {
      localStorage.setItem("qardu_sidebar_collapsed", String(next));
    } catch {
      /* storage unavailable */
    }
    onCollapsedChange?.(next);
  };

  // Close mobile drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mobileOpen) {
        onMobileClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onMobileClose]);

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-200 lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        aria-label={t("Asosiy navigatsiya")}
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-gradient-to-b from-brand-navy-light to-brand-navy text-white border-r border-brand-navy transition-[width,transform] duration-200 ease-in-out shadow-subtle",
          // Desktop collapsed vs expanded
          isCollapsed ? "lg:w-[72px]" : "lg:w-[240px]",
          // Mobile open vs closed
          mobileOpen ? "translate-x-0 w-[260px]" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Collapse / expand toggle on the sidebar edge (desktop) */}
        <button
          type="button"
          onClick={toggleCollapse}
          className="hidden lg:flex absolute -right-3 top-[58px] z-50 items-center justify-center w-6 h-6 rounded-full border border-brand-navy/20 bg-white text-brand-navy shadow-card hover:bg-brand-orange hover:text-brand-navy-dark transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
          aria-label={t(isCollapsed ? "Yon panelni kengaytirish" : "Yon panelni ixchamlashtirish")}
          title={t(isCollapsed ? "Yon panelni kengaytirish" : "Yon panelni ixchamlashtirish")}
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>

        {/* Brand Header */}
        <div className="flex items-center justify-between h-[70px] px-3.5 border-b border-white/15">
          <Link
            href="/"
            onClick={onMobileClose}
            aria-label={t("Bosh sahifaga o'tish")}
            title={t("Bosh sahifaga o'tish")}
            className="flex items-center gap-3 overflow-hidden rounded-lg outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-brand-orange"
          >
            <div className="relative w-10 h-10 shrink-0">
              <Image
                src="/assets/qardu-analytics-logo.svg"
                alt={t("QarDU Analytics logotipi")}
                fill
                sizes="40px"
                className="object-contain"
                priority
              />
            </div>
            {(!isCollapsed || mobileOpen) && (
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white text-sm tracking-tight truncate">
                  {t("QarshiDU Statistika")}
                </span>
                <span className="text-[11px] text-white/85 truncate">
                  {t("Ochiq ma'lumotlar")}
                </span>
              </div>
            )}
          </Link>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onMobileClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 lg:hidden"
            aria-label={t("Menyuni yopish")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <nav
          className={cn(
            "flex-1 py-4 px-2 space-y-1.5",
            isCollapsed && !mobileOpen ? "overflow-visible" : "overflow-y-auto"
          )}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            // The headline-figure pages belong to the university overview.
            const isItemActive =
              item.href === pathname ||
              (item.href === "/" ? pathname.startsWith("/korsatkichlar") : pathname.startsWith(`${item.href}/`));

            return (
              <div key={item.id} className="relative group">
                <Link
                  href={item.href}
                  onClick={(e) => {
                    if (item.href === "#") {
                      e.preventDefault();
                    } else if (mobileOpen) {
                      onMobileClose();
                    }
                  }}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-white",
                    isItemActive
                      ? "bg-brand-orange text-brand-navy-dark font-semibold shadow-sm"
                      : "text-white/85 hover:text-white hover:bg-white/10 cursor-pointer",
                    isCollapsed && !mobileOpen && "mx-auto h-11 w-11 justify-center p-0"
                  )}
                  aria-current={isItemActive ? "page" : undefined}
                  aria-label={isCollapsed && !mobileOpen ? t(item.label) : undefined}
                >
                  <Icon
                    className={cn(
                      "w-[22px] h-[22px] shrink-0 transition-transform duration-150",
                      isItemActive ? "text-brand-navy-dark" : "text-white/80 group-hover:text-white"
                    )}
                  />

                  {(!isCollapsed || mobileOpen) && (
                    <div className="flex flex-col items-start gap-0.5 flex-1 min-w-0">
                      <span className="leading-tight">{t(item.label)}</span>
                      {item.badge && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-white/10 text-white/70">
                          {t(item.badge)}
                        </span>
                      )}
                    </div>
                  )}
                </Link>

                {/* Collapsed Mode Tooltip on Hover */}
                {isCollapsed && !mobileOpen && (
                  <div
                    role="tooltip"
                    className="absolute left-full ml-2.5 top-1/2 -translate-y-1/2 z-50 hidden group-hover:flex items-center px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium whitespace-nowrap shadow-lg pointer-events-none"
                  >
                    {t(item.label)}
                    {item.badge && (
                      <span className="ml-1.5 text-[10px] text-slate-400">({t(item.badge)})</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* University links, right under the menu */}
          <div className="!mt-3 flex flex-col gap-2 border-t border-white/15 pt-3">
            {/* External alumni portal */}
            <div className="relative group">
              <a
                href={ALUMNI_URL}
                target="_blank"
                rel="noreferrer"
                aria-label={t("Bitiruvchilar portali (yangi oynada ochiladi)")}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl border border-white/25 font-medium text-sm text-white/85 hover:text-white hover:border-brand-orange hover:bg-white/10 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white",
                  isCollapsed && !mobileOpen && "mx-auto h-11 w-11 justify-center p-0"
                )}
              >
                <GraduatesIcon className="w-[22px] h-[22px] shrink-0" />
                {(!isCollapsed || mobileOpen) && (
                  <>
                    <span className="flex-1">{t("Bitiruvchilar")}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </>
                )}
              </a>
              {isCollapsed && !mobileOpen && (
                <div
                  role="tooltip"
                  className="absolute left-full ml-2.5 top-1/2 -translate-y-1/2 z-50 hidden group-hover:flex items-center px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium whitespace-nowrap shadow-lg pointer-events-none"
                >
                  {t("Bitiruvchilar")}
                </div>
              )}
            </div>

            {(!isCollapsed || mobileOpen) && (
              <div className="px-2 py-2 rounded-xl bg-white/10 text-[11px] text-white/85 flex flex-col gap-1">
                <span className="font-semibold text-white">{t("QarshiDU Axborot xizmati")}</span>
                <a
                  href="https://qarshidu.uz"
                  target="_blank"
                  rel="noreferrer"
                  className="text-white underline underline-offset-2 hover:no-underline flex items-center gap-1 font-medium"
                >
                  <span>qarshidu.uz</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>
        </nav>

        {/* Sign in */}
        <div className="p-2 border-t border-white/15">
          <div className="relative group">
            {(() => {
              const signInClass = cn(
                "flex w-full items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white font-semibold text-sm text-brand-navy hover:bg-brand-orange hover:text-brand-navy-dark transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-orange",
                isCollapsed && !mobileOpen && "mx-auto h-11 w-11 p-0"
              );
              const signInLabel = isCollapsed && !mobileOpen ? t("Kirish") : undefined;
              const signInContent = (
                <>
                  <LogIn className="w-[22px] h-[22px] shrink-0" aria-hidden="true" />
                  {(!isCollapsed || mobileOpen) && <span>{t("Kirish")}</span>}
                </>
              );
              // Statistics panel configured: open its own login page in this same tab (the panel is
              // a separate section of this site, not an external page). Plain <a>, not next/link:
              // /panel/ is served by another app behind Nginx. Otherwise keep the dialog.
              return panelUrl ? (
                <a
                  href={panelUrl}
                  aria-label={signInLabel}
                  className={signInClass}
                >
                  {signInContent}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setLoginOpen(true);
                    if (mobileOpen) onMobileClose();
                  }}
                  aria-haspopup="dialog"
                  aria-label={signInLabel}
                  className={signInClass}
                >
                  {signInContent}
                </button>
              );
            })()}
            {isCollapsed && !mobileOpen && (
              <div
                role="tooltip"
                className="absolute left-full ml-2.5 top-1/2 -translate-y-1/2 z-50 hidden group-hover:flex items-center px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium whitespace-nowrap shadow-lg pointer-events-none"
              >
                {t("Kirish")}
              </div>
            )}
          </div>
        </div>
      </aside>

      {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)} />}
    </>
  );
}
