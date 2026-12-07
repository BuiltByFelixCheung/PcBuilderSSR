import type { CurrentUser, AuthTokens } from "@/auth/types";
import { appendSetCookies } from "./cookies";

export type ServerSession = {
  user: CurrentUser;
  accessToken: string;
};

type ServerSessionResult = {
  session: ServerSession | null;
  headers: Headers;
};

// Loaders sharing one document request must not rotate the refresh cookie twice.
const sessionCache = new WeakMap<Request, Promise<ServerSessionResult>>();

// React Router hands each loader its own Request instance, so the WeakMap above
// cannot dedupe the root and route loaders of a single document. Rotate a given
// refresh token at most once while a refresh is in flight; otherwise concurrent
// rotations look like token reuse and revoke the user's whole token family.
const inFlightRefreshes = new Map<string, Promise<ServerSessionResult>>();

/**
 * Restore the current user using only the refresh-token cookie. Any collected
 * Set-Cookie headers are merged into `headers` so a loader can return them.
 */
export async function getServerSession(
  request: Request,
  headers: Headers = new Headers(),
): Promise<ServerSession | null> {
  let result = sessionCache.get(request);
  if (!result) {
    const refreshToken = refreshTokenFromCookieHeader(
      request.headers.get("cookie"),
    );

    result = refreshToken
      ? inFlightRefreshes.get(refreshToken) ??
        startRefresh(request, refreshToken)
      : resolveServerSession(request);

    sessionCache.set(request, result);
  }

  const resolved = await result;
  appendSetCookies(headers, resolved.headers);
  return resolved.session;
}

function startRefresh(
  request: Request,
  refreshToken: string,
): Promise<ServerSessionResult> {
  const result = resolveServerSession(request);
  inFlightRefreshes.set(refreshToken, result);
  void result.then(
    () => inFlightRefreshes.delete(refreshToken),
    () => inFlightRefreshes.delete(refreshToken),
  );
  return result;
}

function refreshTokenFromCookieHeader(cookie: string | null): string | null {
  if (!cookie) return null;
  for (const part of cookie.split(";")) {
    const entry = part.trim();
    if (entry.startsWith("refreshToken=")) {
      return entry.slice("refreshToken=".length) || null;
    }
  }
  return null;
}

async function resolveServerSession(
  request: Request,
): Promise<ServerSessionResult> {
  const headers = new Headers();
  const cookie = request.headers.get("cookie");
  if (!cookie) return { session: null, headers };

  try {
    const refresh = await fetch(apiUrl("/api/auth/refresh"), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: "{}",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    appendSetCookies(headers, refresh.headers);

    if (!refresh.ok || refresh.status === 204) {
      return { session: null, headers };
    }

    const tokens = (await refresh.json()) as Partial<AuthTokens> | null;
    if (!tokens?.accessToken) {
      return { session: null, headers };
    }

    const me = await fetch(apiUrl("/api/auth/me"), {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${tokens.accessToken}`,
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!me.ok || me.status === 204) {
      return { session: null, headers };
    }

    const user = (await me.json()) as CurrentUser | null;
    if (!user?.id) {
      return { session: null, headers };
    }

    return { session: { user, accessToken: tokens.accessToken }, headers };
  } catch {
    // Authentication is optional on SSR: an expired cookie or an offline API
    // must not prevent anonymous pages from rendering.
    return { session: null, headers };
  }
}

/** Request-header bridge for authenticated server-side API reads. */
export function getServerApiHeaders(
  request: Request,
  accessToken?: string | null,
): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const cookie = request.headers.get("cookie");
  if (cookie) headers.Cookie = cookie;
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return headers;
}

function apiUrl(path: string): string {
  const baseUrl = process.env.API_INTERNAL_URL?.trim() || "http://localhost:5155";
  return `${baseUrl.replace(/\/+$/, "")}${path}`;
}
