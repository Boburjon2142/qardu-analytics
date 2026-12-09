"use client";

import React from "react";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { ADMISSION_PROGRAMMES } from "@/data/mocks/admission-programmes.mock";
import { useT } from "@/i18n/LanguageProvider";

const COLUMNS = 4;

/** The programmes open for admission, in four equal columns. */
export function AdmissionProgrammes() {
  const t = useT();
  const perColumn = Math.ceil(ADMISSION_PROGRAMMES.length / COLUMNS);

  return (
    <ChartCard
      accent="blue"
      title={t("Qabul yo'nalishlari")}
      subtitle={t("Namunaviy ro'yxat. Universitetning tasdiqlangan ro'yxati emas.")}
    >
      <div className="mt-2 grid grid-cols-1 gap-x-6 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: COLUMNS }, (_, column) => {
          const first = column * perColumn;
          return (
            <ul key={column}>
              {ADMISSION_PROGRAMMES.slice(first, first + perColumn).map((name) => (
                <li key={name} className="border-b border-slate-200/70 py-1.5 text-xs font-medium text-slate-800 sm:text-[13px]">
                  {t(name)}
                </li>
              ))}
            </ul>
          );
        })}
      </div>
    </ChartCard>
  );
}
