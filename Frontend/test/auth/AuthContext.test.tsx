import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthRoles, type Session } from "@/auth/types.ts";
import { useAuth } from "@/auth/use-auth.ts";
import {
  BUILD_PICTURE_EDIT_TOKEN_STORAGE_KEY,
  rememberBuildPictureEditToken,
} from "@/api/builds/picture-edit-token.ts";

const loginRequest = vi.fn();
const logoutRequest = vi.fn();
const registerRequest = vi.fn();
const forgotPasswordRequest = vi.fn();
const resetPasswordRequest = vi.fn();
const bindAuthBridge = vi.fn();
const refreshSession = vi.fn();

vi.mock("@/api/auth.ts", () => ({
  loginRequest: (...args: unknown[]) => loginRequest(...args),
  logoutRequest: (...args: unknown[]) => logoutRequest(...args),
  registerRequest: (...args: unknown[]) => registerRequest(...args),
  forgotPasswordRequest: (...args: unknown[]) => forgotPasswordRequest(...args),
  resetPasswordRequest: (...args: unknown[]) => resetPasswordRequest(...args),
}));

vi.mock("@/api/client.ts", () => ({
  bindAuthBridge: (...args: unknown[]) => bindAuthBridge(...args),
  refreshSession: (...args: unknown[]) => refreshSession(...args),
  retainSession: () => {},
}));

import { AuthProvider } from "@/auth/AuthContext.tsx";

const tokens: Session = {
  accessToken: "access",
  expiresInSeconds: 60,
  user: {
    id: "1",
    email: "a@b.c",
    userName: "ann",
    roles: [AuthRoles.Admin, AuthRoles.Member],
  },
};

function Probe() {
  const auth = useAuth();
  return (
    <div>
      <p>ready:{String(auth.isReady)}</p>
      <p>user:{auth.user?.email ?? "none"}</p>
      <p>token:{auth.accessToken ?? "none"}</p>
      <p>admin:{String(auth.isAdmin)}</p>
      <button type="button" onClick={() => void auth.login("a@b.c", "pw")}>
        login
      </button>
      <button
        type="button"
        onClick={() =>
          void auth.register({
            email: "a@b.c",
            password: "pw",
            userName: "ann",
          })
        }
      >
        register
      </button>
      <button
        type="button"
        onClick={() => void auth.logout().catch(() => undefined)}
      >
        logout
      </button>
      <button
        type="button"
        onClick={() => void auth.forgotPassword({ email: "a@b.c" })}
      >
        forgot
      </button>
      <button
        type="button"
        onClick={() =>
          void auth.resetPassword({
            email: "a@b.c",
            token: "t",
            newPassword: "Password1!",
            confirmNewPassword: "Password1!",
          })
        }
      >
        reset
      </button>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.removeItem(BUILD_PICTURE_EDIT_TOKEN_STORAGE_KEY);
    refreshSession.mockResolvedValue(null);
    loginRequest.mockResolvedValue(tokens);
    registerRequest.mockResolvedValue(tokens.user);
    logoutRequest.mockResolvedValue({});
    forgotPasswordRequest.mockResolvedValue({});
    resetPasswordRequest.mockResolvedValue({});
  });

  it("becomes ready and binds the auth bridge", async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByText("ready:true")).toBeInTheDocument(),
    );
    expect(bindAuthBridge).toHaveBeenCalled();
  });

  it("logs in, registers, logs out, and handles password flows", async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByText("ready:true")).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: "login" }));
    await waitFor(() =>
      expect(screen.getByText("user:a@b.c")).toBeInTheDocument(),
    );
    expect(screen.getByText("admin:true")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "logout" }));
    await waitFor(() =>
      expect(screen.getByText("user:none")).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: "register" }));
    expect(registerRequest).toHaveBeenCalled();
    expect(loginRequest).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "forgot" }));
    expect(forgotPasswordRequest).toHaveBeenCalledWith({ email: "a@b.c" });

    await user.click(screen.getByRole("button", { name: "reset" }));
    expect(resetPasswordRequest).toHaveBeenCalled();
  });

  it("drops guest picture edit tokens when a session starts", async () => {
    rememberBuildPictureEditToken("build-1", "guest-token");
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByText("ready:true")).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: "login" }));
    await waitFor(() =>
      expect(screen.getByText("user:a@b.c")).toBeInTheDocument(),
    );

    expect(
      sessionStorage.getItem(BUILD_PICTURE_EDIT_TOKEN_STORAGE_KEY),
    ).toBeNull();
  });

  it("does not refresh again when another catalog page loads for the same login", async () => {
    refreshSession.mockResolvedValue(tokens);
    const session = { user: tokens.user };
    const { rerender } = render(
      <AuthProvider initialSession={session}>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() =>
      expect(screen.getByText("user:a@b.c")).toBeInTheDocument(),
    );
    expect(refreshSession).toHaveBeenCalledTimes(1);

    rerender(
      <AuthProvider initialSession={{ user: { ...tokens.user } }}>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() =>
      expect(screen.getByText("ready:true")).toBeInTheDocument(),
    );
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(screen.getByText("user:a@b.c")).toBeInTheDocument();
    expect(screen.getByText("token:access")).toBeInTheDocument();
  });

  it("drops the previous access token when another account loads", async () => {
    refreshSession.mockResolvedValue(tokens);
    const { rerender } = render(
      <AuthProvider initialSession={{ user: tokens.user }}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByText("token:access")).toBeInTheDocument(),
    );

    let finish: (value: Session) => void = () => {};
    const pending = new Promise<Session>((resolve) => {
      finish = resolve;
    });
    refreshSession.mockReturnValue(pending);
    const other: Session = {
      ...tokens,
      accessToken: "other",
      user: { ...tokens.user, id: "2", email: "c@d.e", userName: "cam" },
    };
    rerender(
      <AuthProvider initialSession={{ user: other.user }}>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() =>
      expect(screen.getByText("token:none")).toBeInTheDocument(),
    );
    expect(screen.getByText("user:c@d.e")).toBeInTheDocument();
    expect(refreshSession).toHaveBeenCalledTimes(2);

    finish(other);
    await waitFor(() =>
      expect(screen.getByText("token:other")).toBeInTheDocument(),
    );
    expect(screen.getByText("user:c@d.e")).toBeInTheDocument();
  });

  it("clears a signed-in tab when a later loader has no session", async () => {
    refreshSession.mockResolvedValue(tokens);
    const { rerender } = render(
      <AuthProvider initialSession={{ user: tokens.user }}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByText("token:access")).toBeInTheDocument(),
    );

    refreshSession.mockResolvedValue(null);
    rerender(
      <AuthProvider initialSession={null}>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() =>
      expect(screen.getByText("ready:true")).toBeInTheDocument(),
    );
    expect(screen.getByText("user:none")).toBeInTheDocument();
    expect(screen.getByText("token:none")).toBeInTheDocument();
    expect(refreshSession).toHaveBeenCalledTimes(1);
  });

  it("does not call refreshSession on mount when SSR resolved a guest session", async () => {
    render(
      <AuthProvider initialSession={null}>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() =>
      expect(screen.getByText("ready:true")).toBeInTheDocument(),
    );
    expect(screen.getByText("user:none")).toBeInTheDocument();
    expect(screen.getByText("token:none")).toBeInTheDocument();
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it("still clears the session if logout fails", async () => {
    logoutRequest.mockRejectedValue(new Error("offline"));
    loginRequest.mockResolvedValue(tokens);
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByText("ready:true")).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("button", { name: "login" }));
    await waitFor(() =>
      expect(screen.getByText("user:a@b.c")).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("button", { name: "logout" }));
    await waitFor(() =>
      expect(screen.getByText("user:none")).toBeInTheDocument(),
    );
  });
});
