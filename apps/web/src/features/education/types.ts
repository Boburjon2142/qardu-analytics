import type { NamedCount } from "@/features/activity/types";

export interface EducationDataset {
  admission: {
    byLevel: NamedCount[];
    byFunding: NamedCount[];
    byType: NamedCount[];
    trend: NamedCount[];
  };
  performance: {
    grades: NamedCount[];
    goodShareByCourse: NamedCount[];
  };
  attendance: {
    byMonth: NamedCount[];
    byCourse: NamedCount[];
    unexcusedRate: number;
  };
  graduation: {
    byLevel: NamedCount[];
    employment: NamedCount[];
    honors: number;
    trend: NamedCount[];
  };
}
