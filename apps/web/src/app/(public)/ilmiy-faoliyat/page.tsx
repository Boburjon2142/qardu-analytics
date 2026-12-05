"use client";

import React from "react";
import { ActivityPage } from "@/components/activity/ActivityPage";
import { buildResearchView } from "@/features/research/view";

export default function ResearchPage() {
  return <ActivityPage title="Ilmiy faoliyat" buildView={buildResearchView} />;
}
