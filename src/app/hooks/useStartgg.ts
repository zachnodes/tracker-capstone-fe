import { useMutation, useQueryClient } from "@tanstack/react-query";
import { endpoints } from "../api/endpoints";

export interface LinkResult {
  playerId: number;
  gamerTag: string;
}

export interface SyncResult {
  imported: number;
  skipped: number;
}

// The start.gg endpoints send errors back as plain text, others as { message }
async function readError(response: Response, fallback: string) {
  const text = await response.text().catch(function () { return ""; });
  try {
    const body = JSON.parse(text);
    if (typeof body === "string") return body;
    return body?.message ?? body?.title ?? fallback;
  } catch {
    return text || fallback;
  }
}

// Links the signed-in user to a start.gg profile, from a profile URL like https://www.start.gg/user/abc123
export function useLinkStartgg() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async function (profileUrl: string): Promise<LinkResult> {
      const response = await fetch(endpoints.startggLink, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ profileUrl }),
      });

      if (!response.ok) {
        throw new Error(await readError(response, "Couldn't link that start.gg profile."));
      }
      return response.json();
    },
    onSuccess: function () {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
  });
}

// Imports every new set from the linked start.gg account. Sets already imported are skipped.
export function useSyncStartgg() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async function (): Promise<SyncResult> {
      const response = await fetch(endpoints.startggSync, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(await readError(response, "Couldn't sync your start.gg sets."));
      }
      return response.json();
    },
    onSuccess: function () {
      queryClient.invalidateQueries({ queryKey: ["setHistory"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}
