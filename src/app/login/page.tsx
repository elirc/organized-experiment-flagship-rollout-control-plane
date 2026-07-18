import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto grid min-h-screen max-w-5xl place-items-center px-6 py-12">
      <div className="grid w-full gap-8 rounded-[2.5rem] border border-white/70 bg-white/80 p-8 shadow-panel backdrop-blur lg:grid-cols-[1.1fr,0.9fr]">
        <section className="rounded-[2rem] bg-ink p-8 text-white">
          <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">Feature rollout platform</p>
          <h1 className="mt-4 text-4xl font-semibold">Operate releases without shipping a redeploy.</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300">
            Use versioned flags, dependency-aware evaluation, environment scoping, kill switches, and exposure metrics
            to control distributed systems at runtime.
          </p>
        </section>
        <section className="rounded-[2rem] bg-slate-50 p-8">
          <p className="text-sm uppercase tracking-[0.25em] text-aurora">Sign in</p>
          <h2 className="mt-2 text-3xl font-semibold text-ink">Admin console access</h2>
          <div className="mt-6">
            <LoginForm />
          </div>
        </section>
      </div>
    </main>
  );
}
