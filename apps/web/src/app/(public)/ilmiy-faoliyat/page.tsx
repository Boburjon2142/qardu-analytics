"use client";

import React, { useMemo } from "react";
import { ActivityPage } from "@/components/activity/ActivityPage";
import { usePanelHome } from "@/features/dashboard/hooks/usePanelHome";
import { panelResearch } from "@/features/research/panel";
import { buildResearchView, researchViewWith } from "@/features/research/view";

export default function ResearchPage() {
  const values = usePanelHome().data?.values;
  const buildView = useMemo(() => researchViewWith(panelResearch("2024-2025", values)), [values]);
  return <ActivityPage title="Ilmiy faoliyat" buildView={buildView} sampleView={buildResearchView} />;
}
