"use client";

import React from "react";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { ADMISSION_PROGRAMMES } from "@/data/mocks/admission-programmes.mock";
import { useT } from "@/i18n/LanguageProvider";

const COLUMNS = 4;

/** The programmes open for admission, numbered down four equal columns. */
export function AdmissionProgrammes() {
  const t = useT();
  const perColumn = Math.ceil(ADMISSION_PROGRAMMES.length / COLUMNS);

  return (
    <ChartCard
      accent="blue"
      title={t("Qabul yo'nalishlari")}
      unit={`${ADMISSION_PROGRAMMES.length} ${t("ta")}`}
      subtitle={t("Namunaviy ro'yxat. Universitetning tasdiqlangan ro'yxati emas.")}
    >
      <div className="mt-2 grid grid-cols-1 gap-x-6 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: COLUMNS }, (_, column) => {
          const first = column * perColumn;
          return (
            <ol key={column} start={first + 1}>
              {ADMISSION_PROGRAMMES.slice(first, first + perColumn).map((name, i) => (
                <li key={name} className="flex gap-2 border-b border-slate-200/70 py-1.5 text-xs sm:text-[13px]">
                  <span className="w-5 shrink-0 text-right tabular-nums text-slate-500" aria-hidden="true">
                    {first + i + 1}
                  </span>
                  <span className="font-medium text-slate-800">{t(name)}</span>
                </li>
              ))}
            </ol>
          );
        })}
      </div>
    </ChartCard>
  );
}
