import type { Session, CurrentUser } from "@/auth/types";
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

// Every catalog section loads through its own request. A CPU or motherboard
// navigation can still be holding the cookie the chassis page just rotated.
// Sending that cookie to the API again revokes the whole login. Keep the
// finished rotation for the same window the API treats as concurrent use.
const rotationMemoryMs = 60_000;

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
  const existing = inFlightRefreshes.get(refreshToken);
  if (existing) return existing;

  const result = resolveServerSession(request);
  inFlightRefreshes.set(refreshToken, result);
  const forget = () => {
    if (inFlightRefreshes.get(refreshToken) === result) {
      inFlightRefreshes.delete(refreshToken);
    }
  };
  void result.then(
    () => setTimeout(forget, rotationMemoryMs),
    () => setTimeout(forget, rotationMemoryMs),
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
    const body = (await refresh.json()) as Partial<Session> | null;
    if (!body?.accessToken || !body.user?.id) {
      return { session: null, headers };
    }

    return {
      session: { user: body.user, accessToken: body.accessToken },
      headers,
    };
  } catch {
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
