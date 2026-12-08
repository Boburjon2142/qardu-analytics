"use client";

import React from "react";
import { ActivityPage } from "@/components/activity/ActivityPage";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { buildFinanceView } from "@/features/finance/view";
import { buildUniversityFacts } from "@/features/overview/facts";
import { formatNumber } from "@/lib/formatters";

const buildAssets = (period: ReportingPeriod) =>
  buildUniversityFacts(getDatasetByPeriod(period), formatNumber).assets;

export default function FinancePage() {
  return <ActivityPage title="Moliyaviy faoliyat" buildView={buildFinanceView} buildFacts={buildAssets} />;
}
