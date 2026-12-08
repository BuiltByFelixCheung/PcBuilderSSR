import { describe, expect, it } from "vitest";
import { applyDocumentSecurityHeaders } from "../../app/server/security-headers";

describe("applyDocumentSecurityHeaders", () => {
  it("allows the request nonce and the Cloudflare insights beacon", () => {
    const headers = new Headers();
    applyDocumentSecurityHeaders(
      headers,
      new Request("https://dev.pcbuilderhk.site/builds"),
      "abc+/=xyz",
    );

    const policy = headers.get("Content-Security-Policy-Report-Only");
    expect(policy).toContain("script-src 'self' 'nonce-abc+/=xyz' https://static.cloudflareinsights.com");
    expect(policy).toContain("connect-src 'self' https://cloudflareinsights.com");
    expect(headers.get("Content-Security-Policy")).toBeNull();
  });
});
