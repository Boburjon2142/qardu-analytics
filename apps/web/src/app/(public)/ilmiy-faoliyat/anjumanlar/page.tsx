"use client";

import React from "react";
import { PlanPage } from "@/components/activity/PlanPage";
import { buildResearchView } from "@/features/research/view";

export default function ConferencesPage() {
  return (
    <PlanPage
      path="/ilmiy-faoliyat/anjumanlar"
      buildView={buildResearchView}
      back={{ title: "Ilmiy faoliyat", path: "/ilmiy-faoliyat" }}
    />
  );
}
