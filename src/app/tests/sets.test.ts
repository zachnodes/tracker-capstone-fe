import { describe, it, expect } from "vitest";
import { checkSetInput, formatScore, hasResult, isWin, winPct } from "../types/sets";
import type { SetRecord } from "../types/sets";

function makeSet(overrides: Partial<SetRecord>): SetRecord {
  return {
    id: "1",
    opponentTag: "Mango",
    tournamentName: null,
    roundName: null,
    scoreUser: 3,
    scoreOpponent: 1,
    result: "Win",
    source: "Manual",
    playedAt: "2026-12-01T12:00:00Z",
    ...overrides,
  };
}

// The same checks the API runs (SetService.ValidateSet), done in the form before sending.
// Replaces the proposal's password-rule unit tests (Unit Tests 1-2), since that rule was dropped.
describe("checkSetInput", function () {
  it("accepts a win with a matching score", function () {
    const checked = checkSetInput("Mango", "3", "1", "Win");
    expect(checked.error).toBeNull();
    expect(checked.scoreUser).toBe(3);
    expect(checked.scoreOpponent).toBe(1);
  });

  it("accepts a friendly with no result and no score", function () {
    const checked = checkSetInput("Mango", "", "", null);
    expect(checked.error).toBeNull();
    expect(checked.scoreUser).toBeNull();
    expect(checked.scoreOpponent).toBeNull();
  });

  it("rejects a missing opponent tag", function () {
    expect(checkSetInput("   ", "3", "1", "Win").error).toBe("Opponent tag is required.");
  });

  it("rejects only one score", function () {
    expect(checkSetInput("Mango", "3", "", "Win").error).toBe("Enter both scores, or leave both empty.");
  });

  it("rejects negative or non-whole scores", function () {
    expect(checkSetInput("Mango", "-1", "2", "Loss").error).not.toBeNull();
    expect(checkSetInput("Mango", "1.5", "2", "Loss").error).not.toBeNull();
  });

  it("rejects a tie that has a result", function () {
    expect(checkSetInput("Mango", "2", "2", "Win").error).not.toBeNull();
  });

  it("accepts a tie with no result", function () {
    expect(checkSetInput("Mango", "2", "2", null).error).toBeNull();
  });

  it("rejects a result that doesn't match the score", function () {
    expect(checkSetInput("Mango", "1", "3", "Win").error).toBe("The result doesn't match the score.");
  });
});

describe("formatScore", function () {
  it("shows both scores", function () {
    expect(formatScore(makeSet({ scoreUser: 3, scoreOpponent: 2 }))).toBe("3 - 2");
  });

  it("shows a dash when there's no score", function () {
    expect(formatScore(makeSet({ scoreUser: null, scoreOpponent: null }))).toBe("—");
  });
});

describe("hasResult and isWin", function () {
  it("treats a set with no result as not counting", function () {
    expect(hasResult(makeSet({ result: null }))).toBe(false);
    expect(hasResult(makeSet({ result: "Loss" }))).toBe(true);
  });

  it("only counts wins as wins", function () {
    expect(isWin(makeSet({ result: "Win" }))).toBe(true);
    expect(isWin(makeSet({ result: "Loss" }))).toBe(false);
    expect(isWin(makeSet({ result: null }))).toBe(false);
  });
});

// Proposal Unit Test 4: "Validate statistics calculation" (Win, Loss, Win -> 66%)
describe("winPct", function () {
  it("gives 66% for 2 wins out of 3", function () {
    expect(winPct(3, 2)).toBe("66.0");
  });

  it("gives 0 when there are no sets", function () {
    expect(winPct(0, 0)).toBe(0);
  });
});
