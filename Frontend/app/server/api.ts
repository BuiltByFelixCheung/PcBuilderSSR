import { getServerApiHeaders, getServerSession } from "./auth";

export type ServerQueryValue = string | number | boolean | null | undefined;

export type ServerQueryParams =
  | Record<string, ServerQueryValue>
  | URLSearchParams;

export type ServerCatalogPaging = {
  pageIndex: number;
  pageSize: number;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
};

/**
 * Read an internal API endpoint using a relative, allow-listed path. Request
 * URLs are never used as destinations, preventing open-proxy behavior.
 */
export async function serverGet<T>(
  request: Request,
  path: string,
  params?: ServerQueryParams,
  cookieHeaders?: Headers,
  authenticated = false,
): Promise<T> {
  return fetchServerApi<T>(request, path, {
    params,
    cookieHeaders,
    authenticated,
  });
}

/** Mirror the API client's QUERY collection request: paging and filter in the JSON body. */
export async function serverCatalogQuery<T>(
  request: Request,
  path: string,
  params: ServerCatalogPaging,
  body: unknown,
  cookieHeaders?: Headers,
): Promise<T> {
  const payload = {
    pageIndex: params.pageIndex,
    pageSize: params.pageSize,
    ...(params.sortBy ? { sortBy: params.sortBy } : {}),
    sortDirection: params.sortDirection ?? "asc",
    filter: normalizeFilter(body) ?? {},
  };

  return fetchServerApi<T>(request, path, {
    cookieHeaders,
    authenticated: false,
    init: {
      method: "QUERY",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  });
}

type FetchServerApiOptions = {
  params?: ServerQueryParams;
  cookieHeaders?: Headers;
  authenticated?: boolean;
  init?: {
    method: string;
    headers: Record<string, string>;
    body?: string;
  };
};

async function fetchServerApi<T>(
  request: Request,
  path: string,
  options: FetchServerApiOptions,
): Promise<T> {
  const url = apiUrl(path, options.params);
  const session = options.authenticated
    ? await getServerSession(request, options.cookieHeaders)
    : null;

  let response: Response;
  try {
    response = await fetch(url, {
      ...options.init,
      headers: {
        ...getServerApiHeaders(request, session?.accessToken),
        ...options.init?.headers,
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw badGateway("Unable to reach the API.");
  }

  if (!response.ok) {
    const status = response.status >= 500 ? 502 : response.status;
    throw new Response(`API request failed with status ${response.status}.`, {
      status,
    });
  }

  if (response.status === 204) {
    return undefined as T;
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw badGateway("The API returned an invalid response.");
  }
}

/** Match the client API's omission of undefined and incomplete range filters. */
function normalizeFilter(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeFilter);
  if (!value || typeof value !== "object") return value;

  const row = value as Record<string, unknown>;
  if ("min" in row && "max" in row && (row.min == null || row.max == null)) {
    return undefined;
  }

  const entries = Object.entries(row)
    .filter(([, item]) => item !== undefined && item !== null)
    .map(([key, item]) => [key, normalizeFilter(item)] as const);
  return Object.fromEntries(entries);
}

function badGateway(message: string): Response {
  return new Response(message, {
    status: 502,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

function apiUrl(path: string, params?: ServerQueryParams): string {
  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("\\") ||
    !/^\/(?:catalog|master-data|builds|auth\/me)(?:\/|$)/.test(path)
  ) {
    throw badGateway("Invalid internal API path.");
  }

  const baseUrl = process.env.API_INTERNAL_URL?.trim() || "http://localhost:5155";
  const apiPath = path.startsWith("/api/") ? path : `/api${path}`;
  const url = new URL(apiPath.replace(/\/+$/, ""), `${baseUrl.replace(/\/+$/, "")}/`);
  url.search = serializeParams(params);

  if (url.origin !== new URL(baseUrl).origin) {
    throw badGateway("Invalid internal API destination.");
  }
  return url.toString();
}

function serializeParams(params?: ServerQueryParams): string {
  if (!params) return "";
  const search =
    params instanceof URLSearchParams ? params : new URLSearchParams();
  if (!(params instanceof URLSearchParams)) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        search.set(key, String(value));
      }
    }
  }
  return search.toString();
}
