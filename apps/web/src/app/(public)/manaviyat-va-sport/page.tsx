"use client";

import React from "react";
import { ActivityPage } from "@/components/activity/ActivityPage";
import { buildCultureView } from "@/features/culture/view";

export default function CulturePage() {
  return <ActivityPage title="Ma'naviy-ma'rifiy va sport" buildView={buildCultureView} />;
}
