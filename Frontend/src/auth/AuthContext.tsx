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
import { bindAuthBridge, refreshSession, retainSession } from "../api/client.ts";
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

  const applySession = useCallback((tokens: Session) => {
    retainSession();
    forgetBuildPictureEditTokens();
    accessTokenRef.current = tokens.accessToken;
    setAccessToken(tokens.accessToken);
    setUser(tokens.user);
  }, []);

  const clearSession = useCallback(() => {
    accessTokenRef.current = null;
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

    if (initialSession?.user) {
      setUser(initialSession.user);
    } else if (!accessTokenRef.current) {
      setUser(null);
    }
    if (!accessTokenRef.current) {
      setAccessToken(null);
    }
    setIsReady(false);
  }, [initialSession]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    // Opening another catalog section revalidates the root loader, which
    // already rotated the refresh cookie. Refreshing again here presents the
    // cookie that rotation just consumed and the API signs the viewer out.
    // The access token from the first page is still valid for this user.
    if (accessTokenRef.current && initialSession?.user) {
      setUser(initialSession.user);
      setIsReady(true);
      return;
    }

    let cancelled = false;

    void refreshSession().then((tokens) => {
      if (cancelled) return;
      if (tokens) {
        applySession(tokens);
      } else if (initialSession?.user) {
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
