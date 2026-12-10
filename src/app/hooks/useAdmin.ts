import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { endpoints } from "../api/endpoints";

// These match the DTOs in AdminModels.cs
export interface AdminUser {
  id: string;
  email: string;
  role: "User" | "Admin";
  connectCode: string | null;
  startggPlayerId: string | null;
  createdAt: string;
  setCount: number;
  replayCount: number;
}

export interface AdminSet {
  id: string;
  userId: string;
  userEmail: string;
  opponentTag: string;
  tournamentName: string | null;
  roundName: string | null;
  scoreUser: number | null;
  scoreOpponent: number | null;
  result: "Win" | "Loss" | null;
  source: "Manual" | "Startgg";
  playedAt: string;
}

export interface AdminReplay {
  id: string;
  userId: string;
  userEmail: string;
  status: "Pending" | "Processing" | "Complete" | "Failed";
  stageId: number | null;
  playedAt: string | null;
  uploadedAt: string;
  failureReason: string | null;
}

export interface UpdateSetRequest {
  opponentTag: string;
  tournamentName: string | null;
  roundName: string | null;
  result: "Win" | "Loss" | null;
  scoreUser: number | null;
  scoreOpponent: number | null;
  playedAt: string;
}

// Shared fetch for every admin call. Turns the API's error message into a thrown Error.
async function adminFetch(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 403) {
    throw new Error("You don't have admin access. If you were just made admin, log out and back in.");
  }
  if (!response.ok) {
    const errorBody = await response.json().catch(function () { return null; });
    throw new Error(errorBody?.message ?? `Request failed (${response.status})`);
  }
  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: function (): Promise<AdminUser[]> {
      return adminFetch(endpoints.adminUsers, "GET");
    },
  });
}

export function useAdminSets() {
  return useQuery({
    queryKey: ["admin", "sets"],
    queryFn: function (): Promise<AdminSet[]> {
      return adminFetch(endpoints.adminSets, "GET");
    },
  });
}

export function useAdminReplays() {
  return useQuery({
    queryKey: ["admin", "replays"],
    queryFn: function (): Promise<AdminReplay[]> {
      return adminFetch(endpoints.adminReplays, "GET");
    },
  });
}

// After any admin change, refresh the admin tables and anything built from the same data
function useRefreshAfterChange() {
  const queryClient = useQueryClient();
  return function () {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
    queryClient.invalidateQueries({ queryKey: ["setHistory"] });
    queryClient.invalidateQueries({ queryKey: ["replays"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
  };
}

export function useDeleteUser() {
  const refresh = useRefreshAfterChange();
  return useMutation({
    mutationFn: function (id: string) {
      return adminFetch(endpoints.adminUser(id), "DELETE");
    },
    onSuccess: refresh,
  });
}

export function useUpdateSet() {
  const refresh = useRefreshAfterChange();
  return useMutation({
    mutationFn: function (args: { id: string; request: UpdateSetRequest }) {
      return adminFetch(endpoints.adminSet(args.id), "PUT", args.request);
    },
    onSuccess: refresh,
  });
}

export function useDeleteSet() {
  const refresh = useRefreshAfterChange();
  return useMutation({
    mutationFn: function (id: string) {
      return adminFetch(endpoints.adminSet(id), "DELETE");
    },
    onSuccess: refresh,
  });
}

export function useDeleteReplay() {
  const refresh = useRefreshAfterChange();
  return useMutation({
    mutationFn: function (id: string) {
      return adminFetch(endpoints.adminReplay(id), "DELETE");
    },
    onSuccess: refresh,
  });
}
