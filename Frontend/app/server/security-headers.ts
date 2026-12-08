const COMMON: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
};

const CSP_REPORT_ONLY =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data: blob: https:; connect-src 'self'; font-src 'self'; " +
  "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

export function applyDocumentSecurityHeaders(
  headers: Headers,
  request: Request,
  opts?: { cspReportOnly?: boolean },
) {
  for (const [key, value] of Object.entries(COMMON)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  if (new URL(request.url).protocol === "https:") {
    headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }
  const cspHeader =
    opts?.cspReportOnly !== false
      ? "Content-Security-Policy-Report-Only"
      : "Content-Security-Policy";
  if (!headers.has(cspHeader)) headers.set(cspHeader, CSP_REPORT_ONLY);
}
