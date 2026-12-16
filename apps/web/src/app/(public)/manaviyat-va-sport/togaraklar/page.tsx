"use client";

import React from "react";
import { PlanPage } from "@/components/activity/PlanPage";
import { buildCultureView } from "@/features/culture/view";

export default function ClubsPage() {
  return (
    <PlanPage
      path="/manaviyat-va-sport/togaraklar"
      buildView={buildCultureView}
      back={{ title: "Ma'naviy-ma'rifiy va sport", path: "/manaviyat-va-sport" }}
    />
  );
}
