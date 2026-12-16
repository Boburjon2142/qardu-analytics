"use client";

import React from "react";
import { HorizontalBarChart } from "@/components/charts/HorizontalBarChart";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { staffFigures, type PanelStaff } from "@/features/kpi/staffFigures";
import { useT } from "@/i18n/LanguageProvider";
import { localizeDataset } from "@/i18n/localizeDataset";

/** Teacher headcount of every faculty, with search and sorting. */
export function FacultyTeachersCard({ period, panel }: { period: ReportingPeriod; panel?: PanelStaff }) {
  const t = useT();
  const names = new Map(
    localizeDataset(getDatasetByPeriod(period), t).teachersAndResearch.byFaculty.map((f) => [f.id, f.facultyName])
  );
  const byFaculty = staffFigures(period, panel).byFaculty.map((f) => ({ ...f, facultyName: names.get(f.id) ?? f.facultyName }));

  return (
    <DashboardSection title={t("O'qituvchilar fakultetlar kesimida")}>
      <ChartCard
        accent="indigo"
        title={t("O'qituvchilar soni fakultetlar bo'yicha")}
        unit={t("nafar")}
      >
        <HorizontalBarChart
          data={byFaculty.map((item) => ({
            id: item.id,
            name: item.facultyName,
            count: item.teacherCount,
            dscCount: item.dscCount,
            phdCount: item.phdCount,
          }))}
          unit={t("nafar")}
          barColor="#5C61A2"
          allowSorting
          showValues
          minHeight={450}
        />
      </ChartCard>
    </DashboardSection>
  );
}
