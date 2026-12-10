"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Network } from "lucide-react";
import { PlaceholderCard } from "@/components/dashboard/PlaceholderCard";
import { useT } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";

/** Public, names-and-titles-only response of the statistics panel (`GET /panel/api/public/structure`). */
interface Person {
  name: string;
  position: string | null;
}
interface StructureResponse {
  rector: Person | null;
  branches: { direction: string; responsible: string; person: Person | null }[];
}

async function fetchStructure(): Promise<StructureResponse> {
  const res = await fetch("/panel/api/public/structure", { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as StructureResponse;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

function PersonCard({ person, fallback, lead }: { person: Person | null; fallback: string; lead?: boolean }) {
  const t = useT();
  const name = person?.name;
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-white p-3 text-center shadow-card",
        lead ? "w-full max-w-sm sm:p-4" : "h-full w-full"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex items-center justify-center rounded-xl bg-brand-navy font-bold text-white",
          lead ? "h-16 w-16 text-xl" : "h-12 w-12 text-base"
        )}
      >
        {name ? initials(name) : "—"}
      </span>
      <h3 className={cn("font-bold leading-snug text-slate-900", lead ? "text-base" : "text-sm")}>
        {name ?? t("Biriktirilmagan")}
      </h3>
      <p className={cn("leading-snug", lead ? "text-sm font-semibold text-brand-navy" : "text-xs text-slate-500")}>
        {person?.position || t(fallback)}
      </p>
    </div>
  );
}

/** Rector and pro-rectors with their areas, as in the panel's "Boshqaruv tuzilmasi" tree. */
export function ManagementStructure({ className }: { className?: string }) {
  const t = useT();
  const { data, isError } = useQuery({
    queryKey: ["management-structure"],
    queryFn: fetchStructure,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  if (isError || (data && !data.branches.length && !data.rector)) {
    return <PlaceholderCard title="Universitet tuzilmasi" note="Bu bo'lim tayyorlanmoqda." className={className} />;
  }
  if (!data) {
    return (
      <div
        aria-busy="true"
        className={cn("min-h-[220px] animate-pulse rounded-2xl border border-border bg-white/60", className)}
      />
    );
  }

  return (
    <section
      aria-label={t("Boshqaruv tuzilmasi")}
      className={cn("rounded-2xl border border-border bg-white/70 p-3 shadow-card sm:p-5", className)}
    >
      <h2 className="mb-3 flex items-center gap-2 text-sm font-bold tracking-tight text-slate-900 sm:text-base">
        <Network className="h-4 w-4 text-brand-navy" aria-hidden="true" />
        {t("Boshqaruv tuzilmasi")}
      </h2>

      <div className="flex flex-col items-center">
        <PersonCard person={data.rector} fallback="Rektor" lead />
        <span aria-hidden="true" className="hidden h-5 border-l-2 border-dashed border-brand-navy/60 xl:block" />
      </div>

      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:mt-0 xl:flex xl:gap-0">
        {data.branches.map((b) => (
          <li
            key={b.direction}
            className={cn(
              "flex min-w-0 flex-col gap-2",
              // Tree connectors only where the branches sit in one row.
              "xl:relative xl:flex-1 xl:px-1.5 xl:pt-6",
              "xl:before:absolute xl:before:left-0 xl:before:right-0 xl:before:top-0 xl:before:border-t-2 xl:before:border-dashed xl:before:border-brand-navy/60",
              "xl:first:before:left-1/2 xl:last:before:right-1/2 xl:only:before:hidden",
              "xl:after:absolute xl:after:left-1/2 xl:after:top-0 xl:after:h-6 xl:after:border-l-2 xl:after:border-dashed xl:after:border-brand-navy/60"
            )}
          >
            <PersonCard person={b.person} fallback={b.responsible} />
            <p className="rounded-xl border border-border bg-[#F1F5FD] px-3 py-2 text-center text-xs font-semibold leading-snug text-slate-800">
              {b.direction}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
