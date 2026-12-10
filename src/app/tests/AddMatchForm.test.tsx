import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AddMatchForm } from "../components/AddMatchForm";

// Proposal Functional Test 3: "Add match record", tested on the form by itself with a fake API.

function renderForm(onClose = vi.fn()) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AddMatchForm open={true} onClose={onClose} />
    </QueryClientProvider>,
  );
  return onClose;
}

function fakeFetch(ok: boolean, status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    status,
    json: async function () { return body; },
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("AddMatchForm", function () {
  it("sends the set to the API and closes when it saves", async function () {
    const user = userEvent.setup();
    const fetchMock = fakeFetch(true, 200, "new-set-id");
    const onClose = renderForm();

    await user.type(screen.getByLabelText(/^opponent/i), "Mango");
    await user.type(screen.getByLabelText(/^tournament/i), "Sunday Local #41");
    await user.type(screen.getByLabelText(/^round/i), "Losers Round 1");
    await user.type(screen.getByLabelText(/your score/i), "3");
    await user.type(screen.getByLabelText(/their score/i), "1");
    await user.click(screen.getByRole("button", { name: "Add Match" }));

    await waitFor(function () {
      expect(onClose).toHaveBeenCalled();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/Sets/create");
    expect(options.method).toBe("POST");

    const body = JSON.parse(options.body);
    expect(body.opponentTag).toBe("Mango");
    expect(body.tournamentName).toBe("Sunday Local #41");
    expect(body.roundName).toBe("Losers Round 1");
    expect(body.result).toBe("Win"); // the default
    expect(body.scoreUser).toBe(3);
    expect(body.scoreOpponent).toBe(1);
  });

  it("shows an error and doesn't call the API when only one score is entered", async function () {
    const user = userEvent.setup();
    const fetchMock = fakeFetch(true, 200, null);
    renderForm();

    await user.type(screen.getByLabelText(/^opponent/i), "Mango");
    await user.type(screen.getByLabelText(/your score/i), "3");
    await user.click(screen.getByRole("button", { name: "Add Match" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Enter both scores, or leave both empty.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows an error when the score doesn't match the result", async function () {
    const user = userEvent.setup();
    const fetchMock = fakeFetch(true, 200, null);
    renderForm();

    // Result is "Win" by default, but 1-3 is a loss
    await user.type(screen.getByLabelText(/^opponent/i), "Mango");
    await user.type(screen.getByLabelText(/your score/i), "1");
    await user.type(screen.getByLabelText(/their score/i), "3");
    await user.click(screen.getByRole("button", { name: "Add Match" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The result doesn't match the score.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the API's error message and stays open when saving fails", async function () {
    const user = userEvent.setup();
    fakeFetch(false, 500, { message: "Something went wrong on the server." });
    const onClose = renderForm();

    await user.type(screen.getByLabelText(/^opponent/i), "Mango");
    await user.click(screen.getByRole("button", { name: "Add Match" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong on the server.");
    expect(onClose).not.toHaveBeenCalled();
  });
});
