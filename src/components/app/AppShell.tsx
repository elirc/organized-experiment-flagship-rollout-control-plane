"use client";

/**
 * What this file does: Enforces the authenticated shell experience and provides the shared navigation for the control plane.
 * What calls it: src/app/dashboard/page.tsx, src/app/flags/page.tsx, src/app/segments/page.tsx, and src/app/services/page.tsx.
 * What it calls: src/hooks/useSession.ts and the Next.js router/navigation hooks.
 * One thing a junior engineer would likely get wrong: Trusting page-level links alone for access control instead of also checking the session before rendering the shell.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import clsx from "clsx";

import { useLogoutMutation, useSessionQuery } from "@/hooks/useSession";

const navigation = [
  { href: "/dashboard", label: "Overview" },
  { href: "/flags", label: "Flags" },
  { href: "/segments", label: "Segments" },
  { href: "/services", label: "Services" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSessionQuery();
  const logoutMutation = useLogoutMutation();

  useEffect(() => {
    if (session.isError) {
      router.replace("/login");
    }
  }, [router, session.isError]);

  if (session.isLoading) {
    return <main className="mx-auto max-w-6xl px-6 py-16 text-lg">Loading control plane...</main>;
  }

  if (!session.data) {
    return null;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-8 px-6 py-10">
      <header className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-panel backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.25em] text-aurora">Flagship Control Plane</p>
            <h1 className="mt-2 text-3xl font-semibold text-ink">Distributed feature rollout system</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Versioned flags, deterministic percentage rollout, environment scoping, dependency-aware evaluation,
              kill switches, and exposure metrics in one control surface.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm">
            <p className="font-medium text-slate-900">{session.data.name}</p>
            <p className="text-slate-500">{session.data.email}</p>
            <p className="mt-1 font-mono text-xs uppercase tracking-[0.25em] text-slate-500">{session.data.role}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <nav className="flex flex-wrap gap-2">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "rounded-full px-4 py-2 text-sm font-medium transition",
                  pathname === item.href
                    ? "bg-ink text-white"
                    : "bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={async () => {
              await logoutMutation.mutateAsync();
              router.replace("/login");
            }}
            className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-signal hover:text-signal"
          >
            Sign out
          </button>
        </div>
      </header>
      <section>{children}</section>
    </main>
  );
}
