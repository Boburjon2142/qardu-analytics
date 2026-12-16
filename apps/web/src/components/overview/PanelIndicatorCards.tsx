"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PANEL_CARDS, panelValues } from "@/features/dashboard/panelCards";
import { usePanelHome } from "@/features/dashboard/hooks/usePanelHome";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/**
 * Public totals of the statistics panel, laid out like the panel's own home page. Shows only what
 * the panel returns (totals, no names or documents); missing figures are left out, never as 0.
 * Renders nothing while loading or when the panel is unreachable.
 */
export function PanelIndicatorCards() {
  const t = useT();
  const { data } = usePanelHome();
  if (!data) return null;
  const v = panelValues(data);
  const cards = PANEL_CARDS.map((card) => ({ card, value: card.value(v) })).filter((c) => c.value !== null);
  if (cards.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {cards.map(({ card, value }) => {
        const parts = (card.parts ?? []).filter((p) => typeof v[p.key] === "number");
        const whole = parts.reduce((sum, p) => sum + v[p.key], 0);
        const facts = card.facts.filter((f) => typeof v[f.key] === "number");
        // Another site opens in its own tab.
        const external = card.href?.startsWith("http");
        const Arrow = external ? ArrowUpRight : ArrowRight;
        return (
          <article
            key={card.id}
            className={cn(
              "relative flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card",
              card.href &&
                "group transition-all hover:-translate-y-0.5 hover:shadow-cardHover hover:ring-1 hover:ring-primary/40 focus-within:ring-2 focus-within:ring-primary"
            )}
            aria-label={t(card.title)}
          >
            <header>
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                {card.href ? (
                  // The link stretches over the card, so a click anywhere on it opens the page.
                  <Link
                    href={card.href}
                    {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                    className="flex items-center justify-between gap-2 after:absolute after:inset-0 focus:outline-none">
                    {t(card.title)}
                    <Arrow className="h-4 w-4 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                ) : (
                  t(card.title)
                )}
              </h3>
              <p className="text-xs text-slate-500">{t(card.subtitle)}</p>
            </header>
            <p className="text-3xl font-extrabold tabular-nums text-slate-900">
              {typeof value === "number" ? formatNumber(value) : value}{" "}
              <span className="text-sm font-medium text-slate-500">{t(card.unit)}</span>
            </p>
            {parts.length > 0 && whole > 0 && (
              <div>
                <div className="flex h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                  {parts.map((p) => (
                    <span key={p.key} style={{ width: `${(v[p.key] / whole) * 100}%`, background: p.color }} />
                  ))}
                </div>
                <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
                  {parts.map((p) => (
                    <li key={p.key} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-slate-600">
                        <span className="h-2 w-2 rounded-full" style={{ background: p.color }} aria-hidden="true" />
                        {t(p.label)}
                      </span>
                      <b className="tabular-nums text-slate-900">{formatNumber(v[p.key])}</b>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {facts.length > 0 && (
              <dl className="mt-auto grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
                {facts.map((f) => (
                  <div key={f.key} className="flex items-baseline justify-between gap-2">
                    <dt className="text-slate-500">{t(f.label)}</dt>
                    <dd className="font-bold tabular-nums text-slate-900">
                      {formatNumber(v[f.key])}
                      {f.suffix ?? ""}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </article>
        );
      })}
    </div>
  );
}
