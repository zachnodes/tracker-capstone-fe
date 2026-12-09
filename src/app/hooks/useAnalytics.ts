import { useQuery } from "@tanstack/react-query";
import { endpoints } from "../api/endpoints";

// Matches AnalyticsResponse in the .NET API
export interface WinLossGroup {
  name: string;
  games: number;
  wins: number;
  losses: number;
  winRate: number;
}

export interface AnalyticsData {
  hasConnectCode: boolean;
  gamesAnalyzed: number;
  gamesSkipped: number;
  wins: number;
  losses: number;
  winRate: number;
  avgDamage: number;
  avgKills: number;
  avgNeutralWinRate: number;
  avgOpeningsPerKill: number;
  avgDamagePerOpening: number;
  byCharacter: WinLossGroup[];
  byOpponentCharacter: WinLossGroup[];
  byStage: WinLossGroup[];
  byWeek: WinLossGroup[];
}

async function fetchAnalytics(): Promise<AnalyticsData> {
  const response = await fetch(endpoints.analytics, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Could not load analytics");
  }

  return response.json();
}

export function useAnalytics() {
  return useQuery({
    queryKey: ["analytics"],
    queryFn: fetchAnalytics,
    retry: 1,
  });
}
