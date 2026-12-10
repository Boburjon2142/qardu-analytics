import { DashboardDataset, ReportingPeriod } from "../types";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { DashboardAdapter, IDashboardAdapter } from "../adapters/dashboardAdapter";
import { applyPanelData, type PanelHomeResponse } from "../adapters/panelAdapter";

export interface IDashboardRepository {
  /** True when the numbers are synthetic samples, not official university statistics. */
  readonly isSampleData: boolean;
  getDashboardData(period: ReportingPeriod): Promise<DashboardDataset>;
}

export class MockDashboardRepository implements IDashboardRepository {
  readonly isSampleData = true;
  private adapter: IDashboardAdapter;

  constructor(adapter: IDashboardAdapter = new DashboardAdapter()) {
    this.adapter = adapter;
  }

  async getDashboardData(period: ReportingPeriod): Promise<DashboardDataset> {
    // Simulate slight async network delay for TanStack Query and loading states
    await new Promise((resolve) => setTimeout(resolve, 80));
    const rawData = getDatasetByPeriod(period);
    return this.adapter.transformDashboardResponse(rawData, period);
  }
}

/** The panel only holds the current figures, so earlier periods stay sample data. */
const PANEL_PERIOD: ReportingPeriod = "2024-2025";
const PANEL_HOME_URL = "/panel/api/public/home";

/**
 * Sample dataset with the statistics panel's real totals laid over it. If the panel cannot be
 * reached the page shows the sample data unchanged instead of failing.
 * Still `isSampleData`: faculty, building, dormitory and library breakdowns are not in the panel yet.
 */
export class PanelDashboardRepository extends MockDashboardRepository {
  async getDashboardData(period: ReportingPeriod): Promise<DashboardDataset> {
    const base = await super.getDashboardData(period);
    if (period !== PANEL_PERIOD) return base;
    try {
      const res = await fetch(PANEL_HOME_URL, { headers: { Accept: "application/json" } });
      if (!res.ok) return base;
      const panel = (await res.json()) as PanelHomeResponse;
      return applyPanelData(base, panel);
    } catch {
      return base;
    }
  }
}

/** Singleton repository instance; the UI only depends on IDashboardRepository. */
export const dashboardRepository: IDashboardRepository =
  process.env.NODE_ENV === "test" ? new MockDashboardRepository() : new PanelDashboardRepository();

/** Drives the "Sinov ma'lumotlari" notice; it disappears once a real repository is wired in. */
export const USES_SAMPLE_DATA = dashboardRepository.isSampleData;
