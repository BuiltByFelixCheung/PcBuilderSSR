import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  loginRequest,
  logoutRequest,
  registerRequest,
  forgotPasswordRequest,
  resetPasswordRequest,
  changePasswordRequest,
} from "../api/auth.ts";
import { forgetBuildPictureEditTokens } from "../api/builds/picture-edit-token.ts";
import {
  bindAuthBridge,
  refreshSession,
  retainSession,
} from "../api/client.ts";
import { AuthContext } from "./auth-context.ts";
import {
  AuthRoles,
  type AuthContextValue,
  type AuthRole,
  type ClientSession,
  type Session,
  type CurrentUser,
  type RegisterInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
  type ChangePasswordInput,
} from "./types.ts";

export type InitialSession = ClientSession | null;

function sameAccount(
  accessToken: string | null,
  tokenUserId: string | null,
  session: InitialSession | null | undefined,
): boolean {
  return accessToken !== null && session?.user?.id === tokenUserId;
}

export type AuthProviderProps = Readonly<{
  children: ReactNode;
  initialSession?: InitialSession | null;
}>;

export function AuthProvider({ children, initialSession }: AuthProviderProps) {
  const [user, setUser] = useState<CurrentUser | null>(
    () => initialSession?.user ?? null,
  );
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const accessTokenRef = useRef<string | null>(null);
  const tokenUserIdRef = useRef<string | null>(null);

  const applySession = useCallback((tokens: Session) => {
    retainSession();
    forgetBuildPictureEditTokens();
    accessTokenRef.current = tokens.accessToken;
    tokenUserIdRef.current = tokens.user.id;
    setAccessToken(tokens.accessToken);
    setUser(tokens.user);
  }, []);

  const clearSession = useCallback(() => {
    accessTokenRef.current = null;
    tokenUserIdRef.current = null;
    setAccessToken(null);
    setUser(null);
  }, []);

  useLayoutEffect(() => {
    bindAuthBridge({
      getAccessToken: () => accessTokenRef.current,
      applySession,
      clearSession,
    });
  }, [applySession, clearSession]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (initialSession === undefined) return;

    // Keep the bearer token only when this loader is the same account that
    // minted it. A different account, or a signed-out loader, must not keep
    // sending the previous Authorization header.
    if (
      !sameAccount(
        accessTokenRef.current,
        tokenUserIdRef.current,
        initialSession,
      )
    ) {
      accessTokenRef.current = null;
      tokenUserIdRef.current = null;
      setAccessToken(null);
    }
    setUser(initialSession?.user ?? null);
    setIsReady(false);
  }, [initialSession]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    // Opening another catalog section revalidates the root loader, which
    // already rotated the refresh cookie. Refreshing again here presents the
    // cookie that rotation just consumed. The access token from the first page
    // is still valid, but only for this same user.
    if (
      sameAccount(
        accessTokenRef.current,
        tokenUserIdRef.current,
        initialSession,
      )
    ) {
      setUser(initialSession?.user ?? null);
      setIsReady(true);
      return;
    }

    // When SSR explicitly resolved no session (guest), do not fire a second
    // client-side /api/auth/refresh unless this tab already had an access token.
    if (initialSession === null && accessTokenRef.current === null) {
      setIsReady(true);
      return;
    }

    const tokenAtStart = accessTokenRef.current;
    let cancelled = false;

    void refreshSession().then((tokens) => {
      if (cancelled) return;
      // Login or logout replaced this attempt while the refresh was in flight.
      if (accessTokenRef.current !== tokenAtStart) {
        setIsReady(true);
        return;
      }
      if (tokens) {
        applySession(tokens);
      } else if (initialSession?.user || tokenAtStart) {
        clearSession();
      }
      setIsReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [applySession, clearSession, initialSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const tokens = await loginRequest(email, password);
      applySession(tokens);
    },
    [applySession],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      await registerRequest(input);
      await login(input.email, input.password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const forgotPassword = useCallback(async (input: ForgotPasswordInput) => {
    await forgotPasswordRequest(input);
  }, []);

  const resetPassword = useCallback(
    async (input: ResetPasswordInput) => {
      await resetPasswordRequest(input);
      clearSession();
    },
    [clearSession],
  );

  const changePassword = useCallback(
    async (input: ChangePasswordInput) => {
      await changePasswordRequest(input);
      clearSession();
    },
    [clearSession],
  );

  const hasRole = useCallback(
    (role: AuthRole) => user?.roles.includes(role) ?? false,
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      isReady,
      isAuthenticated: user !== null,
      isAdmin: hasRole(AuthRoles.Admin),
      isMember: hasRole(AuthRoles.Member),
      login,
      register,
      forgotPassword,
      resetPassword,
      logout,
      hasRole,
      changePassword,
    }),
    [
      user,
      accessToken,
      isReady,
      hasRole,
      login,
      register,
      logout,
      forgotPassword,
      resetPassword,
      changePassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
