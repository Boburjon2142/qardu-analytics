"use client";

import React from "react";
import { ActivityPage } from "@/components/activity/ActivityPage";
import { PlaceholderCard } from "@/components/dashboard/PlaceholderCard";
import { buildCultureView } from "@/features/culture/view";

export default function CulturePage() {
  return (
    <ActivityPage title="Ma'naviy-ma'rifiy va sport" buildView={buildCultureView}>
      <PlaceholderCard title="Futbol klubi" note="Tayyorlanmoqda" />
    </ActivityPage>
  );
}
