import { useQuery } from "@tanstack/react-query";
import { endpoints } from "../api/endpoints";

// Matches ReplaySummary in the .NET API
export interface ReplaySummary {
  id: string;
  stageId: number | null;
  playedAt: string | null;
  lastFrame: number | null;
  uploadedAt: string;
}

async function fetchReplays(): Promise<ReplaySummary[]> {
  const response = await fetch(endpoints.replays, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Could not load replays");
  }

  return response.json();
}

export function useReplays() {
  return useQuery({
    queryKey: ["replays"],
    queryFn: fetchReplays,
    retry: 1,
  });
}
