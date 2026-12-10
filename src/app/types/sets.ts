export type MatchResult = "Win" | "Loss";
export type MatchSource = "Startgg" | "Manual";

export interface SetRecord {
  id: string;                    // Guid comes through as a string
  opponentTag: string;
  tournamentName: string | null; // string? in C#
  roundName: string | null;      // string? in C#
  scoreUser: number | null;      // null = no score entered
  scoreOpponent: number | null;
  result: MatchResult | null;    // null = no result, e.g. a friendly
  source: MatchSource;
  playedAt: string;
}

export function isWin(match: SetRecord) {
    return match.result === "Win";
}

// Sets that count toward win rate and streaks (friendlies with no result don't)
export function hasResult(match: SetRecord) {
    return match.result !== null;
}

// "3 - 1", or "—" when no score was entered
export function formatScore(match: SetRecord) {
    if (match.scoreUser === null || match.scoreOpponent === null) {
        return "—";
    }
    return `${match.scoreUser} - ${match.scoreOpponent}`;
}

export function winPct(total: number, wins: number) {
    if (total === 0) {
    return 0;
  }
  return Math.trunc((wins / total) * 100).toFixed(1);
}

export interface CheckedSetInput {
    error: string | null;
    scoreUser: number | null;
    scoreOpponent: number | null;
}

// Checks the Add Match / Edit Set form before sending it. Mirrors SetService.ValidateSet in the API.
export function checkSetInput(
    opponentTag: string,
    scoreUserText: string,
    scoreOpponentText: string,
    result: MatchResult | null,
): CheckedSetInput {
    const empty = { scoreUser: null, scoreOpponent: null };

    if (opponentTag.trim() === "") {
        return { error: "Opponent tag is required.", ...empty };
    }

    const userBlank = scoreUserText.trim() === "";
    const opponentBlank = scoreOpponentText.trim() === "";
    if (userBlank && opponentBlank) {
        return { error: null, ...empty }; // no score is fine
    }
    if (userBlank !== opponentBlank) {
        return { error: "Enter both scores, or leave both empty.", ...empty };
    }

    const scoreUser = Number(scoreUserText);
    const scoreOpponent = Number(scoreOpponentText);
    if (!Number.isInteger(scoreUser) || !Number.isInteger(scoreOpponent) || scoreUser < 0 || scoreOpponent < 0) {
        return { error: "Scores must be whole numbers, 0 or higher.", ...empty };
    }

    if (result !== null) {
        if (scoreUser === scoreOpponent) {
            return { error: "A set with a result can't be tied. Choose \"No result\" for a tie.", ...empty };
        }
        if ((scoreUser > scoreOpponent) !== (result === "Win")) {
            return { error: "The result doesn't match the score.", ...empty };
        }
    }

    return { error: null, scoreUser, scoreOpponent };
}
