"use client";

import { useState } from "react";

import { useCreateSegmentMutation, useSegmentsQuery } from "@/hooks/useSegments";
import { useSessionQuery } from "@/hooks/useSession";

export function SegmentConsole() {
  const segmentsQuery = useSegmentsQuery();
  const sessionQuery = useSessionQuery();
  const createSegmentMutation = useCreateSegmentMutation();
  const [name, setName] = useState("beta-testers");
  const [description, setDescription] = useState("Users enrolled in the beta program");
  const [rulesJson, setRulesJson] = useState(
    JSON.stringify([{ attribute: "beta", operator: "equals", value: true }], null, 2),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr,1.1fr]">
      <section className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.25em] text-aurora">Segment authoring</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">Create user segments</h2>
        <form
          className="mt-6 grid gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            await createSegmentMutation.mutateAsync({
              name,
              description,
              rules: JSON.parse(rulesJson),
            });
          }}
        >
          <input value={name} onChange={(event) => setName(event.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3" />
          <input value={description} onChange={(event) => setDescription(event.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3" />
          <textarea value={rulesJson} onChange={(event) => setRulesJson(event.target.value)} rows={8} className="rounded-3xl border border-slate-200 px-4 py-3 font-mono text-xs" />
          <button
            disabled={sessionQuery.data?.role === "VIEWER" || createSegmentMutation.isPending}
            className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {createSegmentMutation.isPending ? "Creating..." : "Create segment"}
          </button>
          {createSegmentMutation.error ? <p className="text-sm text-signal">{createSegmentMutation.error.message}</p> : null}
        </form>
      </section>
      <section className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Saved segments</p>
        <div className="mt-4 grid gap-3">
          {segmentsQuery.data?.map((segment) => (
            <article key={segment.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-ink">{segment.name}</h3>
                  <p className="text-sm text-slate-600">{segment.description}</p>
                </div>
                <span className="font-mono text-xs text-slate-500">{segment.id}</span>
              </div>
              <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-2xl bg-slate-900 p-4 text-xs text-slate-100">
                {JSON.stringify(segment.rules, null, 2)}
              </pre>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
