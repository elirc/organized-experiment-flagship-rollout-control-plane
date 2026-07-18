"use client";

/**
 * What this file does: Wraps flag list and write APIs in React Query hooks used by the admin UI.
 * What calls it: src/components/flags/FlagConsole.tsx.
 * What it calls: src/lib/client/apiClient.ts and the flag REST endpoints.
 * One thing a junior engineer would likely get wrong: Forgetting to invalidate the flag query after a publish or rollback and then debugging stale UI state instead of data flow.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/client/apiClient";
import { type FeatureFlagRecord } from "@/lib/client/contracts";

const FLAGS_QUERY_KEY = ["flags"];

export function useFeatureFlagsQuery() {
  return useQuery({
    queryKey: FLAGS_QUERY_KEY,
    queryFn: () => fetchJson<FeatureFlagRecord[]>("/api/flags", { method: "GET" }),
  });
}

export function useCreateFlagMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: unknown) =>
      fetchJson<FeatureFlagRecord>("/api/flags", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: FLAGS_QUERY_KEY });
    },
  });
}

export function useKillSwitchMutation(flagId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { isKillSwitched: boolean }) =>
      fetchJson<FeatureFlagRecord>(`/api/flags/${flagId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: FLAGS_QUERY_KEY });
    },
  });
}

export function usePublishVersionMutation(flagId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: unknown) =>
      fetchJson<FeatureFlagRecord>(`/api/flags/${flagId}/publish`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: FLAGS_QUERY_KEY });
    },
  });
}

export function useRollbackMutation(flagId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { targetVersionId: string }) =>
      fetchJson<FeatureFlagRecord>(`/api/flags/${flagId}/rollback`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: FLAGS_QUERY_KEY });
    },
  });
}
