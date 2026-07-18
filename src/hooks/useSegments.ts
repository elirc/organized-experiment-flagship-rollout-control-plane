"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/client/apiClient";
import { type SegmentRecord } from "@/lib/client/contracts";

const SEGMENTS_QUERY_KEY = ["segments"];

export function useSegmentsQuery() {
  return useQuery({
    queryKey: SEGMENTS_QUERY_KEY,
    queryFn: () => fetchJson<SegmentRecord[]>("/api/segments", { method: "GET" }),
  });
}

export function useCreateSegmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: unknown) =>
      fetchJson<SegmentRecord>("/api/segments", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SEGMENTS_QUERY_KEY });
    },
  });
}
