"use client";

import React from "react";
import { PlanPage } from "@/components/activity/PlanPage";
import { buildCultureView } from "@/features/culture/view";

export default function EventsPage() {
  return (
    <PlanPage
      path="/manaviyat-va-sport/tadbirlar"
      buildView={buildCultureView}
      back={{ title: "Ma'naviy-ma'rifiy va sport", path: "/manaviyat-va-sport" }}
    />
  );
}
