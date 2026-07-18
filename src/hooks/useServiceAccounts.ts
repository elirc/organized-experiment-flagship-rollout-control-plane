"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/client/apiClient";
import { type ServiceAccountRecord } from "@/lib/client/contracts";

const SERVICE_QUERY_KEY = ["service-accounts"];

export function useServiceAccountsQuery() {
  return useQuery({
    queryKey: SERVICE_QUERY_KEY,
    queryFn: () => fetchJson<ServiceAccountRecord[]>("/api/services", { method: "GET" }),
  });
}

export function useCreateServiceAccountMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: unknown) =>
      fetchJson<{ serviceAccount: ServiceAccountRecord; plaintextToken: string }>("/api/services", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SERVICE_QUERY_KEY });
    },
  });
}
