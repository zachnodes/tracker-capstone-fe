import { useMutation, useQueryClient } from "@tanstack/react-query";
import { endpoints } from "../api/endpoints";

// Saves (or clears, with an empty string) the signed-in user's Slippi connect code
export function useSetConnectCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async function (connectCode: string) {
      const response = await fetch(endpoints.connectCode, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ connectCode }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(function () { return null; });
        throw new Error(errorBody?.message ?? "Couldn't save your connect code");
      }
    },
    onSuccess: function () {
      // The code decides which replays count as yours, so refresh everything built on it
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
  });
}
