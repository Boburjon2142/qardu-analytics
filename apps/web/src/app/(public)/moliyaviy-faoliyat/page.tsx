"use client";

import React from "react";
import { ActivityPage } from "@/components/activity/ActivityPage";
import { buildFinanceView } from "@/features/finance/view";

export default function FinancePage() {
  return <ActivityPage title="Moliyaviy faoliyat" buildView={buildFinanceView} />;
}
