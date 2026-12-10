import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginPage } from "../components/LoginPage";

// Proposal Functional Tests 1-2 (login) at the component level, plus the register form.
// The login and register hooks are replaced with fakes, so no API or router is needed.

const fakes = vi.hoisted(function () {
  return {
    login: { mutate: vi.fn(), reset: vi.fn(), isPending: false, isError: false, error: null as Error | null },
    register: { mutateAsync: vi.fn(), reset: vi.fn(), isPending: false, isError: false, error: null as Error | null },
  };
});

vi.mock("../hooks/useLogin", function () {
  return { useLogin: function () { return fakes.login; } };
});

vi.mock("../hooks/useRegister", function () {
  return { useRegister: function () { return fakes.register; } };
});

beforeEach(function () {
  fakes.login.mutate = vi.fn();
  fakes.login.isError = false;
  fakes.login.error = null;
  fakes.register.mutateAsync = vi.fn().mockResolvedValue(undefined);
  fakes.register.isError = false;
  fakes.register.error = null;
});

describe("LoginPage", function () {
  it("signs in with the email and password entered", async function () {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText(/^email/i), "test@test.com");
    await user.type(screen.getByLabelText(/^password/i), "Password1!");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(fakes.login.mutate).toHaveBeenCalledWith({ email: "test@test.com", password: "Password1!" });
  });

  it("shows the login error message", function () {
    fakes.login.isError = true;
    fakes.login.error = new Error("Invalid email or password");
    render(<LoginPage />);

    expect(screen.getByText("Invalid email or password")).toBeInTheDocument();
  });

  it("switches to the register form", async function () {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Register" }));

    expect(screen.getByText("Create an Account")).toBeInTheDocument();
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
  });

  it("won't register when the passwords don't match", async function () {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Register" }));
    await user.type(screen.getByLabelText(/^email/i), "new@test.com");
    await user.type(screen.getByLabelText(/^password/i), "Password1!");
    await user.type(screen.getByLabelText(/confirm password/i), "Different1!");
    await user.click(screen.getByRole("button", { name: "Register" }));

    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    expect(fakes.register.mutateAsync).not.toHaveBeenCalled();
  });

  it("registers, then logs straight in with the same details", async function () {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Register" }));
    await user.type(screen.getByLabelText(/^email/i), "new@test.com");
    await user.type(screen.getByLabelText(/^password/i), "Password1!");
    await user.type(screen.getByLabelText(/confirm password/i), "Password1!");
    await user.click(screen.getByRole("button", { name: "Register" }));

    await waitFor(function () {
      expect(fakes.login.mutate).toHaveBeenCalledWith({ email: "new@test.com", password: "Password1!" });
    });
    expect(fakes.register.mutateAsync).toHaveBeenCalledWith({ email: "new@test.com", password: "Password1!" });
  });
});
