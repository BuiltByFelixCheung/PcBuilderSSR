import { describe, expect, it } from "vitest";
import { loadNotFound } from "@/ssr/loaders";

describe("not-found route loader", () => {
  it("answers an unmatched path with HTTP 404", () => {
    const request = new Request("https://pcbuilderhk.site/some/unknown/path");

    const result = loadNotFound(request);

    expect(result.init?.status).toBe(404);
  });
});
