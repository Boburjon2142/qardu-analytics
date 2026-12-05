"use client";

import React from "react";
import { ActivityPage } from "@/components/activity/ActivityPage";
import { buildEducationView } from "@/features/education/summary";

export default function EducationPage() {
  return <ActivityPage title="O'quv faoliyati" buildView={buildEducationView} />;
}
