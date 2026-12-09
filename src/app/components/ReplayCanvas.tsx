import { useEffect, useRef } from "react";
import type { ResolvedFrame, ResolvedPlayer } from "../hooks/useReplayFrames";
import { stagesById } from "../stages";
import type { StageData } from "../stages";

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const WORLD_SCALE = 4;
const PLAYER_COLORS = ["#ef4444", "#3b82f6"];

interface ReplayCanvasProps {
  frames: ResolvedFrame[];
  frameIndex: number;
  stageId: number | null;
}

function drawStage(ctx: CanvasRenderingContext2D, stage: StageData) {
  ctx.save();
  ctx.lineWidth = 1; // world units, so the line scales with the stage

  for (const [color, points] of stage.parts) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i];
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, player: ResolvedPlayer, color: string) {
  ctx.save();
  ctx.translate(player.x, player.y); // raw Melee coordinates

  if (player.pathString) {
    ctx.scale(player.facingDirection === -1 ? -1 : 1, 1);

    // correct the oversized/offset path data
    ctx.scale(0.1, 0.1);
    ctx.translate(-500, 500);
    ctx.scale(1, -1);

    ctx.fillStyle = color;
    ctx.fill(new Path2D(player.pathString));
  } else {
    // fallback: small marker if no animation resolved for this frame
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fillStyle = "gray";
    ctx.fill();
  }

  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D, frame: ResolvedFrame, stage: StageData | null) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.save();

  // world space: canvas center + single Y flip
  ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  ctx.scale(WORLD_SCALE, -WORLD_SCALE);

  if (stage) {
    drawStage(ctx, stage);
  }

  for (let i = 0; i < frame.players.length; i++) {
    const player = frame.players[i];
    if (player) {
      drawPlayer(ctx, player, PLAYER_COLORS[i % PLAYER_COLORS.length]);
    }
  }

  ctx.restore();
}

export function ReplayCanvas({ frames, frameIndex, stageId }: ReplayCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(function () {
    const canvas = canvasRef.current;
    if (!canvas || frames.length === 0) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    const stage = stageId !== null ? stagesById[stageId] ?? null : null;
    drawFrame(ctx, frames[frameIndex], stage);
  }, [frames, frameIndex, stageId]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      style={{ width: "100%", height: "auto", background: "#020617" }}
    />
  );
}
