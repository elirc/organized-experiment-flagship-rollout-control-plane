"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useLoginMutation } from "@/hooks/useSession";

export function LoginForm() {
  const router = useRouter();
  const loginMutation = useLoginMutation();
  const [email, setEmail] = useState("admin@flagship.dev");
  const [password, setPassword] = useState("Password123!");

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        await loginMutation.mutateAsync({ email, password });
        router.replace("/dashboard");
      }}
    >
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-slate-700">Email</span>
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-0 transition focus:border-aurora"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-slate-700">Password</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-0 transition focus:border-aurora"
        />
      </label>
      <button
        type="submit"
        className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        {loginMutation.isPending ? "Signing in..." : "Sign in"}
      </button>
      {loginMutation.error ? <p className="text-sm text-signal">{loginMutation.error.message}</p> : null}
      <p className="text-xs leading-6 text-slate-500">
        Seeded users: `admin@flagship.dev`, `operator@flagship.dev`, and `viewer@flagship.dev` with password
        `Password123!`.
      </p>
    </form>
  );
}
