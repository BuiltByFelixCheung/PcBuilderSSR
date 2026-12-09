import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { Session } from "../auth/types";

type AuthBridge = {
  getAccessToken: () => string | null;
  applySession: (tokens: Session) => void;
  clearSession: () => void;
};

const anonymousAuthPath =
  /\/auth\/(login|register|refresh|logout|forgot-password|reset-password)(?:\?|$)/;

let bridge: AuthBridge = {
  getAccessToken: () => null,
  applySession: () => {},
  clearSession: () => {},
};

let refreshPromise: Promise<Session | null> | null = null;
let sessionVersion = 0;
const retriedRequests = new WeakSet<InternalAxiosRequestConfig>();

/** A login landed after an older refresh started. That refresh must not sign it out. */
export function retainSession(): void {
  sessionVersion += 1;
}

export function bindAuthBridge(next: AuthBridge) {
  bridge = next;
}

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = bridge.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config;
    if (
      !original ||
      error.code === "ERR_CANCELED" ||
      error.response?.status !== 401
    ) {
      throw error;
    }

    // A guest build is readable by link. A 401 on that read must not refresh
    // and then wipe the signed-in session.
    if (
      shouldSkipRefresh(original) ||
      isPublicBuildRead(original) ||
      retriedRequests.has(original)
    ) {
      throw error;
    }

    retriedRequests.add(original);

    const tokens = await refreshSession();
    if (!tokens) {
      throw error;
    }

    original.headers.Authorization = `Bearer ${tokens.accessToken}`;
    return api(original);
  },
);

export async function refreshSession(): Promise<Session | null> {
  refreshPromise ??= (async () => {
    const version = sessionVersion;
    try {
      const { data, status } = await axios.post<Session>(
        "/api/auth/refresh",
        {},
        { withCredentials: true },
      );
      if (status === 204 || !data?.accessToken) {
        return null;
      }
      // A login that arrived while this refresh was in flight owns the session.
      // Applying this response would replace that access token and user.
      if (version !== sessionVersion) {
        return null;
      }
      bridge.applySession(data);
      return data;
    } catch {
      if (version === sessionVersion) bridge.clearSession();
      return null;
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

function shouldSkipRefresh(config: InternalAxiosRequestConfig): boolean {
  return anonymousAuthPath.test(requestPath(config));
}

const publicBuildRead = /^\/api\/builds\/[0-9a-f-]{36}(?:\/pictures)?$/i;
const publicPictureContent =
  /^\/api\/builds\/pictures\/[0-9a-f-]{36}\/content$/i;

function isPublicBuildRead(config: InternalAxiosRequestConfig): boolean {
  if ((config.method ?? "get").toLowerCase() !== "get") {
    return false;
  }
  const path = requestPath(config);
  return publicBuildRead.test(path) || publicPictureContent.test(path);
}

function requestPath(config: InternalAxiosRequestConfig): string {
  const url = config.url ?? "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    try {
      return new URL(url).pathname;
    } catch {
      return url;
    }
  }

  return `${config.baseURL ?? ""}${url}`;
}
