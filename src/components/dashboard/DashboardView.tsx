"use client";

import { useDashboardMetricsQuery } from "@/hooks/useDashboardMetrics";

export function DashboardView() {
  const metricsQuery = useDashboardMetricsQuery();

  if (metricsQuery.isLoading) {
    return <div className="rounded-[2rem] bg-white/80 p-8 shadow-panel">Loading exposure metrics...</div>;
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 lg:grid-cols-3">
        <article className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
          <p className="text-sm uppercase tracking-[0.25em] text-aurora">Runtime</p>
          <h2 className="mt-3 text-2xl font-semibold text-ink">Real-time evaluator</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Every SDK request flows through one dependency-aware evaluation service with deterministic bucketing and
            short-lived decision caching.
          </p>
        </article>
        <article className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
          <p className="text-sm uppercase tracking-[0.25em] text-gold">Safety</p>
          <h2 className="mt-3 text-2xl font-semibold text-ink">Kill switch + rollback</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Operators can disable a flag immediately or promote a previous immutable version without rewriting history.
          </p>
        </article>
        <article className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
          <p className="text-sm uppercase tracking-[0.25em] text-signal">Operations</p>
          <h2 className="mt-3 text-2xl font-semibold text-ink">Exposure metrics</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            The dashboard aggregates evaluation traffic by flag, version, environment, and variant for fast operator
            reads.
          </p>
        </article>
      </section>
      <section className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Past 7 days</p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">Flag exposure summary</h2>
        </div>
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="pb-3">Flag</th>
                <th className="pb-3">Active version</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Total exposures</th>
                <th className="pb-3">Breakdown</th>
              </tr>
            </thead>
            <tbody>
              {metricsQuery.data?.map((metric) => (
                <tr key={metric.id} className="border-t border-slate-100 align-top">
                  <td className="py-4">
                    <p className="font-medium text-slate-900">{metric.name}</p>
                    <p className="font-mono text-xs text-slate-500">{metric.key}</p>
                  </td>
                  <td className="py-4">v{metric.activeVersionNumber ?? "none"}</td>
                  <td className="py-4">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                      {metric.isKillSwitched ? "KILL SWITCHED" : metric.status}
                    </span>
                  </td>
                  <td className="py-4 text-lg font-semibold text-ink">{metric.totalExposures}</td>
                  <td className="py-4">
                    <div className="flex flex-wrap gap-2">
                      {metric.metrics.map((entry) => (
                        <span key={`${entry.environment}-${entry.variant}`} className="rounded-full bg-slate-50 px-3 py-1 text-xs text-slate-600">
                          {entry.environment}:{entry.variant}={entry.count}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
