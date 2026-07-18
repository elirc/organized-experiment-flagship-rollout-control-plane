"use client";

/**
 * What this file does: Renders the admin console for creating, publishing, rolling back, and kill-switching flags.
 * What calls it: src/app/flags/page.tsx.
 * What it calls: src/hooks/useFeatureFlags.ts, src/hooks/useSegments.ts, and src/hooks/useSession.ts.
 * One thing a junior engineer would likely get wrong: Embedding business rules in the component instead of treating this as a thin client over the backend contracts.
 */
import { useMemo, useState } from "react";

import {
  useCreateFlagMutation,
  useFeatureFlagsQuery,
  useKillSwitchMutation,
  usePublishVersionMutation,
  useRollbackMutation,
} from "@/hooks/useFeatureFlags";
import { useSegmentsQuery } from "@/hooks/useSegments";
import { useSessionQuery } from "@/hooks/useSession";
import { type FeatureFlagRecord } from "@/lib/client/contracts";

const starterRules = [
  {
    environment: "PRODUCTION",
    priority: 1,
    percentage: 25,
    variant: "enabled",
    enabled: true,
  },
];

export function FlagConsole() {
  const flagsQuery = useFeatureFlagsQuery();
  const segmentsQuery = useSegmentsQuery();
  const sessionQuery = useSessionQuery();
  const createFlagMutation = useCreateFlagMutation();
  const [key, setKey] = useState("checkout.one-click");
  const [name, setName] = useState("One-click checkout");
  const [description, setDescription] = useState("Accelerates repeat purchases for eligible users.");
  const [changelog, setChangelog] = useState("Initial release");
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [rulesJson, setRulesJson] = useState(JSON.stringify(starterRules, null, 2));
  const [dependenciesJson, setDependenciesJson] = useState("[]");

  const isReadOnly = sessionQuery.data?.role === "VIEWER";
  const segmentHint = useMemo(
    () => segmentsQuery.data?.map((segment) => `${segment.name} -> ${segment.id}`).join("\n") ?? "No segments yet",
    [segmentsQuery.data],
  );

  return (
    <div className="grid gap-6">
      <section className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
        <div className="flex flex-col gap-2">
          <p className="text-sm uppercase tracking-[0.25em] text-aurora">New flag</p>
          <h2 className="text-2xl font-semibold text-ink">Create a versioned feature flag</h2>
          <p className="text-sm leading-6 text-slate-600">
            Segment IDs available for rollout rules:
            <br />
            <span className="whitespace-pre-wrap font-mono text-xs text-slate-500">{segmentHint}</span>
          </p>
        </div>
        <form
          className="mt-6 grid gap-4 lg:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            await createFlagMutation.mutateAsync({
              key,
              name,
              description,
              changelog,
              publishImmediately,
              rolloutRules: JSON.parse(rulesJson),
              dependencies: JSON.parse(dependenciesJson),
            });
          }}
        >
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">Key</span>
            <input value={key} onChange={(event) => setKey(event.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3" />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">Name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3" />
          </label>
          <label className="flex flex-col gap-2 lg:col-span-2">
            <span className="text-sm font-medium">Description</span>
            <input value={description} onChange={(event) => setDescription(event.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3" />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">Changelog</span>
            <input value={changelog} onChange={(event) => setChangelog(event.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3" />
          </label>
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3">
            <input type="checkbox" checked={publishImmediately} onChange={(event) => setPublishImmediately(event.target.checked)} />
            <span className="text-sm font-medium">Publish immediately</span>
          </label>
          <label className="flex flex-col gap-2 lg:col-span-2">
            <span className="text-sm font-medium">Rollout rules JSON</span>
            <textarea value={rulesJson} onChange={(event) => setRulesJson(event.target.value)} rows={10} className="rounded-3xl border border-slate-200 px-4 py-3 font-mono text-xs" />
          </label>
          <label className="flex flex-col gap-2 lg:col-span-2">
            <span className="text-sm font-medium">Dependencies JSON</span>
            <textarea value={dependenciesJson} onChange={(event) => setDependenciesJson(event.target.value)} rows={5} className="rounded-3xl border border-slate-200 px-4 py-3 font-mono text-xs" />
          </label>
          <button disabled={isReadOnly || createFlagMutation.isPending} type="submit" className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
            {createFlagMutation.isPending ? "Creating..." : "Create flag"}
          </button>
          {createFlagMutation.error ? <p className="text-sm text-signal">{createFlagMutation.error.message}</p> : null}
        </form>
      </section>
      <section className="grid gap-4">
        {flagsQuery.data?.map((flag) => (
          <FlagCard key={flag.id} flag={flag} readOnly={Boolean(isReadOnly)} />
        ))}
      </section>
    </div>
  );
}

function FlagCard({ flag, readOnly }: { flag: FeatureFlagRecord; readOnly: boolean }) {
  const killSwitchMutation = useKillSwitchMutation(flag.id);
  const publishMutation = usePublishVersionMutation(flag.id);
  const rollbackMutation = useRollbackMutation(flag.id);

  return (
    <article className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-slate-500">{flag.key}</p>
          <h3 className="mt-2 text-2xl font-semibold text-ink">{flag.name}</h3>
          <p className="mt-2 text-sm text-slate-600">{flag.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{flag.status}</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {flag.isKillSwitched ? "Kill switched" : `Active v${flag.activeVersion?.versionNumber ?? "none"}`}
          </span>
          <button
            type="button"
            disabled={readOnly || killSwitchMutation.isPending}
            onClick={() => killSwitchMutation.mutate({ isKillSwitched: !flag.isKillSwitched })}
            className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {flag.isKillSwitched ? "Disable kill switch" : "Trigger kill switch"}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr,0.7fr]">
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">Active rollout rules</p>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-2xl bg-slate-900 p-4 text-xs text-slate-100">
            {JSON.stringify(flag.activeVersion?.rolloutRules ?? [], null, 2)}
          </pre>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">Version history</p>
          <div className="mt-3 flex flex-col gap-3">
            {flag.versions.map((version) => (
              <div key={version.id} className="rounded-2xl border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">v{version.versionNumber}</p>
                    <p className="text-xs text-slate-500">{version.changelog ?? "No changelog"}</p>
                  </div>
                  <button
                    type="button"
                    disabled={readOnly || rollbackMutation.isPending || !version.isPublished}
                    onClick={() => rollbackMutation.mutate({ targetVersionId: version.id })}
                    className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Roll back
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-6 rounded-3xl bg-slate-50 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-slate-900">Publish a new version</summary>
        {/* ⚠️ SENIOR NOTE: The UI previews version history, but the backend in src/services/featureFlagService.ts still owns rollback safety and publish validation. */}
        <PublishVersionForm flag={flag} readOnly={readOnly} publishMutation={publishMutation} />
      </details>
    </article>
  );
}

function PublishVersionForm({
  flag,
  readOnly,
  publishMutation,
}: {
  flag: FeatureFlagRecord;
  readOnly: boolean;
  publishMutation: ReturnType<typeof usePublishVersionMutation>;
}) {
  const [rulesJson, setRulesJson] = useState(JSON.stringify(flag.activeVersion?.rolloutRules ?? starterRules, null, 2));
  const [dependenciesJson, setDependenciesJson] = useState(
    JSON.stringify(
      (flag.activeVersion?.dependencies ?? []).map((dependency) => ({
        requiredFlagKey: dependency.requiredFlag.key,
        requiredVariant: dependency.requiredVariant ?? undefined,
      })),
      null,
      2,
    ),
  );
  const [changelog, setChangelog] = useState(`Version ${(flag.versions[0]?.versionNumber ?? 1) + 1} update`);

  return (
    <form
      className="mt-4 grid gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        await publishMutation.mutateAsync({
          changelog,
          rolloutRules: JSON.parse(rulesJson),
          dependencies: JSON.parse(dependenciesJson),
        });
      }}
    >
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Changelog</span>
        <input value={changelog} onChange={(event) => setChangelog(event.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3" />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Rollout rules JSON</span>
        <textarea value={rulesJson} onChange={(event) => setRulesJson(event.target.value)} rows={8} className="rounded-3xl border border-slate-200 px-4 py-3 font-mono text-xs" />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Dependencies JSON</span>
        <textarea value={dependenciesJson} onChange={(event) => setDependenciesJson(event.target.value)} rows={5} className="rounded-3xl border border-slate-200 px-4 py-3 font-mono text-xs" />
      </label>
      <button disabled={readOnly || publishMutation.isPending} type="submit" className="rounded-2xl bg-aurora px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
        {publishMutation.isPending ? "Publishing..." : "Publish version"}
      </button>
      {publishMutation.error ? <p className="text-sm text-signal">{publishMutation.error.message}</p> : null}
    </form>
  );
}
