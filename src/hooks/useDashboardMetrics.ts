"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/client/apiClient";
import { type DashboardMetricRecord } from "@/lib/client/contracts";

export function useDashboardMetricsQuery() {
  return useQuery({
    queryKey: ["dashboard-metrics"],
    queryFn: () => fetchJson<DashboardMetricRecord[]>("/api/metrics/summary", { method: "GET" }),
  });
}
