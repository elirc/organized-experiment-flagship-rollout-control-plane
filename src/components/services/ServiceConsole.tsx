"use client";

import { useState } from "react";

import { useServiceAccountsQuery, useCreateServiceAccountMutation } from "@/hooks/useServiceAccounts";
import { useSessionQuery } from "@/hooks/useSession";

const environments = ["DEVELOPMENT", "STAGING", "PRODUCTION"] as const;

export function ServiceConsole() {
  const servicesQuery = useServiceAccountsQuery();
  const sessionQuery = useSessionQuery();
  const createServiceMutation = useCreateServiceAccountMutation();
  const [name, setName] = useState("Checkout API");
  const [slug, setSlug] = useState("checkout-api");
  const [allowedEnvironments, setAllowedEnvironments] = useState<Array<(typeof environments)[number]>>([
    "STAGING",
    "PRODUCTION",
  ]);

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr,1.1fr]">
      <section className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.25em] text-aurora">SDK access</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">Provision service credentials</h2>
        <form
          className="mt-6 grid gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            await createServiceMutation.mutateAsync({
              name,
              slug,
              allowedEnvironments,
            });
          }}
        >
          <input value={name} onChange={(event) => setName(event.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3" />
          <input value={slug} onChange={(event) => setSlug(event.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3" />
          <div className="rounded-3xl border border-slate-200 p-4">
            <p className="text-sm font-medium text-slate-900">Allowed environments</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {environments.map((environment) => (
                <label key={environment} className="flex items-center gap-2 rounded-full bg-slate-50 px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={allowedEnvironments.includes(environment)}
                    onChange={(event) => {
                      setAllowedEnvironments((current) =>
                        event.target.checked
                          ? [...current, environment]
                          : current.filter((value) => value !== environment),
                      );
                    }}
                  />
                  {environment}
                </label>
              ))}
            </div>
          </div>
          <button
            disabled={sessionQuery.data?.role !== "ADMIN" || createServiceMutation.isPending}
            className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {createServiceMutation.isPending ? "Provisioning..." : "Create service account"}
          </button>
          {createServiceMutation.data ? (
            <div className="rounded-3xl border border-gold/30 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">One-time plaintext token:</p>
              <p className="mt-2 font-mono text-xs">{createServiceMutation.data.plaintextToken}</p>
            </div>
          ) : null}
          {createServiceMutation.error ? <p className="text-sm text-signal">{createServiceMutation.error.message}</p> : null}
        </form>
      </section>
      <section className="rounded-[2rem] bg-white/85 p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Provisioned services</p>
        <div className="mt-4 grid gap-3">
          {servicesQuery.data?.map((service) => (
            <article key={service.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-ink">{service.name}</h3>
                  <p className="font-mono text-xs text-slate-500">{service.slug}</p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700">
                  {service.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {service.allowedEnvironments.map((environment) => (
                  <span key={environment} className="rounded-full bg-white px-3 py-1 text-xs text-slate-600">
                    {environment}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
