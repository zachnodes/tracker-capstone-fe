import { useQuery } from "@tanstack/react-query";
import { endpoints } from "../api/endpoints";

export interface ResolvedPlayer {
  x: number;
  y: number;
  facingDirection: number;
  percent: number;
  stocksRemaining: number;
  pathString: string | null;
}

export interface ResolvedFrame {
  frame: number;
  players: (ResolvedPlayer | null)[];
}

// Only the fields the viewer uses. Slippi sends more than this.
export interface ReplayPlayerSettings {
  playerIndex: number;
  characterId: number | null;
  displayName: string;
  connectCode: string;
}

export interface ReplaySettings {
  stageId: number | null;
  players: ReplayPlayerSettings[];
}

export interface RatioStat {
  count: number;
  total: number;
  ratio: number | null;
}

// One entry per player, from Slippi's getStats().overall
export interface PlayerOverallStats {
  playerIndex: number;
  totalDamage: number;
  killCount: number;
  conversionCount: number;
  successfulConversions: RatioStat;
  openingsPerKill: RatioStat;
  damagePerOpening: RatioStat;
  neutralWinRatio: RatioStat;
}

export interface ProcessedReplay {
  settings: ReplaySettings;
  stats: PlayerOverallStats[];
  frames: ResolvedFrame[];
}

async function fetchReplayFrames(replayId: string): Promise<ProcessedReplay> {
  const response = await fetch(endpoints.replayFrames(replayId), {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Could not load replay");
  }

  return response.json();
}

export function useReplayFrames(replayId: string | null) {
  return useQuery({
    queryKey: ["replayFrames", replayId],
    queryFn: function () {
      return fetchReplayFrames(replayId!);
    },
    enabled: replayId !== null, // don't fetch until a replay is picked
    staleTime: Infinity,        // a processed replay never changes
    retry: 1,
  });
}
