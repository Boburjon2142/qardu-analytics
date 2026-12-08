"use client";

import React from "react";
import { ActivityPage } from "@/components/activity/ActivityPage";
import { AdmissionProgrammes } from "@/components/education/AdmissionProgrammes";
import { EDUCATION_CARD_SLUGS } from "@/features/education/cardPages";
import { buildEducationView } from "@/features/education/summary";

export default function EducationPage() {
  return (
    <ActivityPage
      title="O'quv faoliyati"
      buildView={buildEducationView}
      cardPages={{ path: "/oquv-faoliyati", slugs: EDUCATION_CARD_SLUGS }}
    >
      <AdmissionProgrammes />
    </ActivityPage>
  );
}
