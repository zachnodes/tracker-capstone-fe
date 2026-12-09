import { useState, useEffect } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  ArrowLeft,
  SkipBack,
  SkipForward,
  Search,
  FolderOpen,
  ChevronRight,
} from "lucide-react";
import { ReplayCanvas } from "./ReplayCanvas";
import { useReplayFrames } from "../hooks/useReplayFrames";
import type { PlayerOverallStats, ReplayPlayerSettings, ResolvedFrame } from "../hooks/useReplayFrames";
import { useReplays } from "../hooks/useReplays";
import type { ReplaySummary } from "../hooks/useReplays";
import { stagesById } from "../stages";
import { Button } from "./ui/button";

// ─── Data ─────────────────────────────────────────────────────────────────────

const FRAMES_PER_SECOND = 60;
const SKIP_FRAMES = 5 * FRAMES_PER_SECOND; // skip buttons jump 5 seconds

// Slippi external character IDs, in order (0 = Captain Falcon ... 25 = Ganondorf)
const CHARACTER_NAMES = [
  "Captain Falcon", "Donkey Kong", "Fox", "Mr. Game & Watch", "Kirby", "Bowser",
  "Link", "Luigi", "Mario", "Marth", "Mewtwo", "Ness", "Peach", "Pikachu",
  "Ice Climbers", "Jigglypuff", "Samus", "Yoshi", "Zelda", "Sheik", "Falco",
  "Young Link", "Dr. Mario", "Roy", "Pichu", "Ganondorf",
];

const CHAR_COLORS: Record<string, string> = {
  Fox:              "#e8804a",
  Falco:            "#4a8ef5",
  Marth:            "#7b5ea7",
  Sheik:            "#3a9e6f",
  Jigglypuff:       "#e87aad",
  Peach:            "#f56fa0",
  "Captain Falcon": "#ff6b2b",
  Pikachu:          "#f0c040",
  Samus:            "#c47a2a",
  "Ice Climbers":   "#6ab8e8",
  Luigi:            "#5ab840",
  Link:             "#6dab3c",
  Mewtwo:           "#a070c8",
  Ganondorf:        "#8b4513",
};

function characterName(characterId: number | null) {
  if (characterId === null) {
    return "Unknown";
  }
  return CHARACTER_NAMES[characterId] ?? "Unknown";
}

function stageName(stageId: number | null) {
  if (stageId === null) {
    return "Unknown stage";
  }
  return stagesById[stageId]?.name ?? `Stage ${stageId}`;
}

function formatClock(frameCount: number) {
  const totalSeconds = Math.floor(frameCount / FRAMES_PER_SECOND);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function replayDate(summary: ReplaySummary) {
  return new Date(summary.playedAt ?? summary.uploadedAt);
}

function formatDate(summary: ReplaySummary) {
  return replayDate(summary).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(summary: ReplaySummary) {
  return replayDate(summary).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function formatRatio(value: number | null | undefined, decimals: number) {
  if (value === null || value === undefined) {
    return "—";
  }
  return value.toFixed(decimals);
}

// Builds the stat rows for the panel from Slippi's overall stats
function buildStatRows(p1: PlayerOverallStats | undefined, p2: PlayerOverallStats | undefined) {
  return [
    { label: "Damage Dealt", p1: p1 ? `${Math.round(p1.totalDamage)}%` : "—", p2: p2 ? `${Math.round(p2.totalDamage)}%` : "—" },
    { label: "Kills", p1: p1 ? `${p1.killCount}` : "—", p2: p2 ? `${p2.killCount}` : "—" },
    { label: "Neutral Wins", p1: p1 ? `${p1.neutralWinRatio.count}` : "—", p2: p2 ? `${p2.neutralWinRatio.count}` : "—" },
    { label: "Conversions", p1: p1 ? `${p1.conversionCount}` : "—", p2: p2 ? `${p2.conversionCount}` : "—" },
    { label: "Openings / Kill", p1: formatRatio(p1?.openingsPerKill.ratio, 1), p2: formatRatio(p2?.openingsPerKill.ratio, 1) },
    { label: "Damage / Opening", p1: formatRatio(p1?.damagePerOpening.ratio, 1), p2: formatRatio(p2?.damagePerOpening.ratio, 1) },
  ];
}

function findStats(stats: PlayerOverallStats[], player: ReplayPlayerSettings | undefined) {
  if (!player) {
    return undefined;
  }
  return stats.find(function (entry) {
    return entry.playerIndex === player.playerIndex;
  });
}

function stocksAtEnd(frames: ResolvedFrame[], slot: number) {
  if (frames.length === 0) {
    return 0;
  }
  return frames[frames.length - 1].players[slot]?.stocksRemaining ?? 0;
}

// ─── Component ────────────────────────────────────────────────────────────────
export function GameViewer({ onBack }: { onBack: () => void }) {
  const [selectedReplayId, setSelectedReplayId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [query, setQuery] = useState("");
  const [frameIndex, setFrameIndex] = useState(0);

  const { data: replayList, isLoading: listLoading } = useReplays();
  const replays = replayList ?? [];
  const selectedSummary = replays.find(function (r) {
    return r.id === selectedReplayId;
  });

  const { data: replay, isLoading } = useReplayFrames(selectedReplayId);
  const frames = replay?.frames ?? [];
  const hasFrames = frames.length > 0;

  useEffect(function () {
    if (!playing || frames.length === 0) {
      return;
    }
    let animationId = 0;
    let lastTime: number | null = null;
    let leftover = 0; // milliseconds not yet turned into a whole game frame
    const msPerFrame = 1000 / FRAMES_PER_SECOND;

    // requestAnimationFrame runs at the monitor's refresh rate (60, 120, 144Hz...),
    // so advance by elapsed time instead of one frame per tick. Melee is 60 fps.
    function step(now: number) {
      if (lastTime !== null) {
        leftover += now - lastTime;
        const framesToAdvance = Math.floor(leftover / msPerFrame);
        if (framesToAdvance > 0) {
          leftover -= framesToAdvance * msPerFrame;
          setFrameIndex(function (current) {
            return (current + framesToAdvance) % frames.length;
          });
        }
      }
      lastTime = now;
      animationId = requestAnimationFrame(step);
    }

    animationId = requestAnimationFrame(step);
    return function () {
      cancelAnimationFrame(animationId);
    };
  }, [playing, frames.length]);

  function selectReplay(id: string) {
    setSelectedReplayId(id);
    setPlaying(false);
    setFrameIndex(0);
  }

  function togglePlaying() {
    if (hasFrames) {
      setPlaying(!playing);
    }
  }

  function skipBack() {
    setFrameIndex(Math.max(0, frameIndex - SKIP_FRAMES));
  }

  function skipForward() {
    setFrameIndex(Math.min(frames.length - 1, frameIndex + SKIP_FRAMES));
  }

  function matchesSearch(summary: ReplaySummary) {
    const q = query.toLowerCase();
    return (
      q === "" ||
      stageName(summary.stageId).toLowerCase().includes(q) ||
      formatDate(summary).toLowerCase().includes(q)
    );
  }

  const filtered = replays.filter(matchesSearch);

  const p1Settings = replay?.settings.players[0];
  const p2Settings = replay?.settings.players[1];
  const p1Name = characterName(p1Settings?.characterId ?? null);
  const p2Name = characterName(p2Settings?.characterId ?? null);
  const p1Color = CHAR_COLORS[p1Name] ?? "#ef4444";
  const p2Color = CHAR_COLORS[p2Name] ?? "#3b82f6";
  const statRows = replay
    ? buildStatRows(findStats(replay.stats, p1Settings), findStats(replay.stats, p2Settings))
    : [];
  const progressPct = hasFrames ? (frameIndex / (frames.length - 1)) * 100 : 0;

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="fixed inset-0 z-0 opacity-[0.03]" style={{
        backgroundImage: `linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)`,
        backgroundSize: "50px 50px",
      }} />

      {/* Header */}
      <header className="relative z-10 border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm sticky top-0">
        <div className="container mx-auto px-4 py-3 flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="text-slate-400 hover:text-white hover:bg-slate-800 gap-2 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div className="h-5 w-px bg-slate-700 shrink-0" />
          <div className="flex items-center gap-2 min-w-0">
            <FolderOpen className="w-4 h-4 text-red-500 shrink-0" />
            <span className="text-white font-semibold text-sm truncate">Replay Viewer</span>
            {selectedSummary && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span className="text-slate-400 text-sm truncate">
                  {stageName(selectedSummary.stageId)} · {formatDate(selectedSummary)} {formatTime(selectedSummary)}
                </span>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 container mx-auto px-4 py-6">
        <div className="grid grid-cols-[320px_1fr] gap-6 items-start">

          {/* ── Replay Browser ── */}
          <aside className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-white font-semibold text-sm">Replays</h2>
              <span className="text-slate-600 text-xs">{filtered.length} files</span>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stage or date…"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-slate-600"
              />
            </div>

            {/* Replay list */}
            <div className="space-y-1.5 max-h-[calc(100vh-220px)] overflow-y-auto pr-0.5" style={{ scrollbarWidth: "none" }}>
              {listLoading && <p className="text-slate-600 text-xs px-1">Loading replays...</p>}
              {!listLoading && replays.length === 0 && (
                <p className="text-slate-600 text-xs px-1">No processed replays yet. Upload a .slp file from the Dashboard.</p>
              )}
              {filtered.map((r) => (
                <ReplayCard
                  key={r.id}
                  replay={r}
                  selected={selectedReplayId === r.id}
                  onClick={() => selectReplay(r.id)}
                />
              ))}
            </div>
          </aside>

          {/* ── Player + Stats ── */}
          <div className="space-y-4 min-w-0">

            {/* Video Player */}
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-black shadow-2xl shadow-black/50">

              {/* Player screen */}
              <div className="relative w-full bg-black" style={{ aspectRatio: "16/9" }}>
                {hasFrames ? (
                  <ReplayCanvas frames={frames} frameIndex={frameIndex} stageId={replay?.settings.stageId ?? null} />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-slate-950">
                    <FolderOpen className="w-10 h-10 text-slate-700" />
                    <p className="text-slate-600 text-sm">
                      {isLoading ? "Loading replay..." : "Select a replay to load"}
                    </p>
                  </div>
                )}
              </div>

              {/* Controls bar */}
              <div className="bg-slate-950 border-t border-slate-800/60 px-4 py-3 space-y-2.5">
                {/* Progress */}
                <div className="relative w-full h-1 bg-slate-800 rounded-full">
                  <div className="h-full bg-red-600 rounded-full" style={{ width: `${progressPct}%` }} />
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button onClick={skipBack} className="text-slate-600 hover:text-white transition-colors disabled:text-slate-800" disabled={!hasFrames}>
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      onClick={togglePlaying}
                      disabled={!hasFrames}
                      className="text-white hover:text-red-400 transition-colors disabled:text-slate-700"
                    >
                      {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                    </button>
                    <button onClick={skipForward} className="text-slate-600 hover:text-white transition-colors disabled:text-slate-800" disabled={!hasFrames}>
                      <SkipForward className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-2 ml-1">
                      <button
                        onClick={() => setMuted(m => !m)}
                        className="text-slate-500 hover:text-white transition-colors"
                      >
                        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                      <div className="w-16 h-1 bg-slate-800 rounded-full">
                        <div className="h-full bg-slate-500 rounded-full" style={{ width: muted ? "0%" : "70%" }} />
                      </div>
                    </div>

                    <span className="text-slate-600 text-xs font-mono">
                      {hasFrames ? `${formatClock(frameIndex)} / ${formatClock(frames.length)}` : "0:00 / —:——"}
                    </span>
                  </div>

                  <button className="text-slate-500 hover:text-white transition-colors">
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* ── Stats Panel ── */}
            {replay ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
                {/* Header row */}
                <div className="grid grid-cols-[1fr_auto_1fr] border-b border-slate-800">
                  <PlayerHeader
                    character={p1Name}
                    displayName={p1Settings?.displayName ?? ""}
                    color={p1Color}
                    stocks={stocksAtEnd(frames, 0)}
                    alignRight={false}
                  />

                  <div className="flex flex-col items-center justify-center px-4 border-x border-slate-800">
                    <span className="text-slate-500 text-xs font-bold tracking-widest">VS</span>
                    <span className="text-slate-600 text-xs mt-1">{stageName(replay.settings.stageId)}</span>
                  </div>

                  <PlayerHeader
                    character={p2Name}
                    displayName={p2Settings?.displayName ?? ""}
                    color={p2Color}
                    stocks={stocksAtEnd(frames, 1)}
                    alignRight={true}
                  />
                </div>

                {/* Stat rows */}
                <div className="divide-y divide-slate-800/60">
                  {statRows.map((row) => (
                    <StatRow
                      key={row.label}
                      label={row.label}
                      p1={row.p1}
                      p2={row.p2}
                      p1Color={p1Color}
                      p2Color={p2Color}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-6 py-8 text-center">
                <p className="text-slate-600 text-sm">Load a replay to see match statistics</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CharBadge({ char, size }: { char: string; size: "sm" | "lg" }) {
  const color = CHAR_COLORS[char] ?? "#888888";
  const abbr = char.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  if (size === "lg") {
    return (
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-lg"
        style={{ backgroundColor: `${color}28`, border: `2px solid ${color}60`, color }}
      >
        {abbr}
      </div>
    );
  }

  return (
    <div
      className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm text-white shrink-0"
      style={{ backgroundColor: `${color}22`, border: `1.5px solid ${color}50`, color }}
    >
      {abbr}
    </div>
  );
}

function PlayerHeader({
  character, displayName, color, stocks, alignRight,
}: {
  character: string; displayName: string; color: string; stocks: number; alignRight: boolean;
}) {
  const filled = Math.max(0, Math.min(4, stocks));

  return (
    <div className={`flex items-center gap-3 px-5 py-4 ${alignRight ? "flex-row-reverse" : ""}`}>
      <CharBadge char={character} size="sm" />
      <div className={alignRight ? "text-right" : ""}>
        <div className="text-white font-semibold text-sm">{character}</div>
        {displayName && <div className="text-slate-500 text-xs">{displayName}</div>}
        <div className={`flex items-center gap-1.5 mt-0.5 ${alignRight ? "justify-end" : ""}`}>
          {Array.from({ length: filled }).map((_, i) => (
            <span key={`f${i}`} className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: color }} />
          ))}
          {Array.from({ length: 4 - filled }).map((_, i) => (
            <span key={`e${i}`} className="w-2 h-2 rounded-full inline-block bg-slate-700" />
          ))}
        </div>
      </div>
    </div>
  );
}

function ReplayCard({ replay, selected, onClick }: { replay: ReplaySummary; selected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-lg border px-3 py-2.5 transition-all ${
        selected
          ? "bg-slate-800 border-slate-600"
          : "bg-slate-900/60 border-slate-800 hover:bg-slate-800/60 hover:border-slate-700"
      }`}
    >
      <div className="flex items-center gap-2.5">
        {/* Stage + date */}
        <div className="flex-1 min-w-0">
          <div className="text-slate-300 text-xs font-medium truncate">{stageName(replay.stageId)}</div>
          <div className="text-slate-600 text-xs">{formatDate(replay)} · {formatTime(replay)}</div>
        </div>

        {/* Duration */}
        <div className="shrink-0">
          <span className="text-slate-600 text-xs font-mono">
            {replay.lastFrame !== null ? formatClock(replay.lastFrame) : "—"}
          </span>
        </div>
      </div>
    </button>
  );
}

function StatRow({
  label, p1, p2, p1Color, p2Color,
}: {
  label: string; p1: string; p2: string; p1Color: string; p2Color: string;
}) {
  const p1Num = parseFloat(p1.replace(/[^0-9.]/g, ""));
  const p2Num = parseFloat(p2.replace(/[^0-9.]/g, ""));
  const hasNumbers = !isNaN(p1Num) && !isNaN(p2Num) && p1Num + p2Num > 0;
  const p1Pct = hasNumbers ? (p1Num / (p1Num + p2Num)) * 100 : 50;

  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center px-5 py-3 gap-4">
      <span className="font-mono text-sm font-semibold text-right" style={{ color: p1Color }}>{p1}</span>

      <div className="flex flex-col items-center gap-1.5 w-40">
        <span className="text-slate-500 text-xs text-center">{label}</span>
        {hasNumbers && (
          <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden flex">
            <div
              className="h-full rounded-l-full"
              style={{ width: `${p1Pct}%`, backgroundColor: p1Color }}
            />
            <div
              className="h-full rounded-r-full"
              style={{ width: `${100 - p1Pct}%`, backgroundColor: p2Color }}
            />
          </div>
        )}
      </div>

      <span className="font-mono text-sm font-semibold" style={{ color: p2Color }}>{p2}</span>
    </div>
  );
}
