const COMMON: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
};

function contentSecurityPolicy(nonce: string): string {
  return (
    "default-src 'self'; " +
    `script-src 'self' 'nonce-${nonce}' https://static.cloudflareinsights.com; ` +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob: https:; " +
    "connect-src 'self' https://cloudflareinsights.com; " +
    "font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; " +
    "frame-ancestors 'none'"
  );
}

function publicHttps(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded === "https") return true;
  if (new URL(request.url).protocol === "https:") return true;
  return process.env.PUBLIC_APP_URL?.trim().startsWith("https://") ?? false;
}

export function applyDocumentSecurityHeaders(
  headers: Headers,
  request: Request,
  nonce: string,
) {
  for (const [key, value] of Object.entries(COMMON)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  if (publicHttps(request)) {
    headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }
  // `npm run dev` leaves NODE_ENV unset or development (report-only).
  // `npm run start` / react-router-serve sets NODE_ENV=production (enforce).
  const cspHeader =
    process.env.NODE_ENV === "production"
      ? "Content-Security-Policy"
      : "Content-Security-Policy-Report-Only";
  if (!headers.has(cspHeader)) headers.set(cspHeader, contentSecurityPolicy(nonce));
}
