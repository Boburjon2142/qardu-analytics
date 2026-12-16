"use client";

import { useQuery } from "@tanstack/react-query";
import type { PanelHomeResponse } from "../adapters/panelAdapter";

const PANEL_HOME_URL = "/panel/api/public/home";

/** Numbers-only public totals of the statistics panel; `null` when the panel cannot be reached. */
export function usePanelHome() {
  return useQuery({
    queryKey: ["panel-home"],
    queryFn: async (): Promise<PanelHomeResponse | null> => {
      try {
        const res = await fetch(PANEL_HOME_URL, { headers: { Accept: "application/json" } });
        return res.ok ? ((await res.json()) as PanelHomeResponse) : null;
      } catch {
        return null;
      }
    },
    staleTime: 1000 * 60 * 5,
  });
}
