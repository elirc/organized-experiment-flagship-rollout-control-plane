"use client";

/**
 * What this file does: Owns the client-side session query plus login/logout mutations.
 * What calls it: src/components/app/AppShell.tsx and src/components/auth/LoginForm.tsx.
 * What it calls: src/lib/client/apiClient.ts and the auth API routes.
 * One thing a junior engineer would likely get wrong: Sprinkling fetch() calls directly inside UI event handlers instead of centralizing session lifecycle in one hook.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/client/apiClient";
import { type SessionUser } from "@/lib/client/contracts";

const SESSION_QUERY_KEY = ["session"];

export function useSessionQuery() {
  return useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: () => fetchJson<SessionUser>("/api/auth/session", { method: "GET" }),
    retry: false,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      fetchJson<SessionUser>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: (user) => {
      queryClient.setQueryData(SESSION_QUERY_KEY, user);
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      fetchJson<{ success: boolean }>("/api/auth/logout", {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: SESSION_QUERY_KEY });
    },
  });
}
