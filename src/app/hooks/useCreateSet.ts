import { useMutation, useQueryClient } from "@tanstack/react-query";
import { endpoints } from "../api/endpoints";
import type { MatchResult } from "../types/sets";

// Matches CreateSetRequest in the API
export interface CreateSetRequest {
  opponentTag: string;
  tournamentName: string | null;
  roundName: string | null;
  result: MatchResult | null;   // null = no result (friendlies)
  scoreUser: number | null;     // both scores, or neither
  scoreOpponent: number | null;
  playedAt: string;
}

export function useCreateSet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async function (request: CreateSetRequest) {
      const response = await fetch(endpoints.createSet, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(function () { return null; });
        throw new Error(errorBody?.message ?? `Couldn't save the match (${response.status})`);
      }
    },
    onSuccess: function () {
      // Refresh everything built from sets: the Dashboard, the Matches page and the admin tables
      queryClient.invalidateQueries({ queryKey: ["setHistory"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}
