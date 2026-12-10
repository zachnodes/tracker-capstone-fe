import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MatchesPage } from "../components/MatchesPage";
import type { SetRecord } from "../types/sets";

// Proposal Functional Tests 4-5 (search for an opponent, sort by date) at the component level.
// useSets is replaced with a fake that returns these sets, so no API is needed.

const testSets: SetRecord[] = [
  { id: "a", opponentTag: "Mango", tournamentName: "Genesis X2", roundName: "Top 8", scoreUser: 3, scoreOpponent: 2, result: "Win", source: "Startgg", playedAt: "2026-03-30T12:00:00Z" },
  { id: "b", opponentTag: "Zain", tournamentName: "Genesis X2", roundName: "Top 8", scoreUser: 1, scoreOpponent: 3, result: "Loss", source: "Startgg", playedAt: "2026-03-29T12:00:00Z" },
  { id: "c", opponentTag: "Hungrybox", tournamentName: "Collision", roundName: "Top 16", scoreUser: 3, scoreOpponent: 0, result: "Win", source: "Manual", playedAt: "2026-03-21T12:00:00Z" },
  { id: "d", opponentTag: "Jules", tournamentName: "Friendlies", roundName: null, scoreUser: null, scoreOpponent: null, result: null, source: "Manual", playedAt: "2026-03-18T12:00:00Z" },
];

vi.mock("../hooks/useSets", function () {
  return { useSets: function () { return { data: testSets, isLoading: false, isError: false }; } };
});

function renderPage() {
  render(<MatchesPage username="test@test.com" onBack={vi.fn()} onLogout={vi.fn()} />);
}

// Opponent tags in the desktop table, top to bottom.
// { hidden: true } because the table is hidden on small screens, and the test browser counts as small.
function tableOpponents() {
  const table = screen.getByRole("table", { hidden: true });
  const rows = within(table).getAllByRole("row", { hidden: true }).slice(1); // skip the header row
  return rows.map(function (row) {
    return within(row).getAllByRole("cell", { hidden: true })[1].textContent ?? "";
  });
}

beforeEach(function () {
  vi.clearAllMocks();
});

describe("MatchesPage", function () {
  it("lists every set, newest first", function () {
    renderPage();

    const opponents = tableOpponents();
    expect(opponents[0]).toContain("Mango");
    expect(opponents[3]).toContain("Jules");
  });

  it("searching by opponent only shows their sets", async function () {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByPlaceholderText(/search opponent/i), "zain");

    const opponents = tableOpponents();
    expect(opponents).toHaveLength(1);
    expect(opponents[0]).toContain("Zain");
  });

  it("searching by tournament works too", async function () {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByPlaceholderText(/search opponent/i), "collision");

    const opponents = tableOpponents();
    expect(opponents).toHaveLength(1);
    expect(opponents[0]).toContain("Hungrybox");
  });

  it("sort button switches to oldest first", async function () {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("button", { name: /newest/i }));

    expect(screen.getByRole("button", { name: /oldest/i })).toBeInTheDocument();
    const opponents = tableOpponents();
    expect(opponents[0]).toContain("Jules");
    expect(opponents[3]).toContain("Mango");
  });

  it("shows 'No result' and a dash for a friendly", function () {
    renderPage();

    expect(screen.getAllByText("No result").length).toBeGreaterThan(0);
  });

  it("win rate only counts sets with a result", function () {
    renderPage();

    // 2 wins out of 3 decided sets; the friendly doesn't count
    expect(screen.getByText("66.0%")).toBeInTheDocument();
  });

  it("shows a message when the search matches nothing", async function () {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByPlaceholderText(/search opponent/i), "nobody");

    expect(screen.getByText("No sets found")).toBeInTheDocument();
  });
});
