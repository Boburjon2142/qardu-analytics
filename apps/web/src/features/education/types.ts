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
    byYear: NamedCount[];
    byCourse: NamedCount[];
    unexcusedRate: number;
  };
  graduation: {
    byLevel: NamedCount[];
    employment: NamedCount[];
    byField: NamedCount[];
    honors: number;
    trend: NamedCount[];
  };
}
