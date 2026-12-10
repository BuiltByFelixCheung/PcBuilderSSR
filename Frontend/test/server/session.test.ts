import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "../../app/server/auth";
import { serverCatalogQuery, serverGet } from "../../app/server/api";

const user = {
  id: "1",
  email: "a@b.c",
  userName: "ann",
  roles: ["Member"],
};

function refreshResponse(accessToken: string, setCookie: string) {
  const headers = new Headers();
  headers.append("set-cookie", setCookie);
  return new Response(
    JSON.stringify({
      accessToken,
      expiresInSeconds: 60,
      user,
    }),
    { status: 200, headers },
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("getServerSession", () => {
  it("dedupes a refresh that is still in flight", async () => {
    let resolveFetch: (response: Response) => void = () => {};
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const cookie = "refreshToken=token-a";
    const firstHeaders = new Headers();
    const secondHeaders = new Headers();
    const first = getServerSession(
      new Request("https://app.test/cpus", { headers: { cookie } }),
      firstHeaders,
    );
    const second = getServerSession(
      new Request("https://app.test/motherboards", { headers: { cookie } }),
      secondHeaders,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolveFetch(
      refreshResponse("access", "refreshToken=token-b; Path=/; HttpOnly"),
    );

    await expect(first).resolves.toMatchObject({ accessToken: "access" });
    await expect(second).resolves.toMatchObject({ accessToken: "access" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(firstHeaders.get("set-cookie")).toBe(
      secondHeaders.get("set-cookie"),
    );
    expect(firstHeaders.get("set-cookie")).toContain("refreshToken=token-b");
  });

  it("does not replay a finished refresh onto a later request", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        refreshResponse("access-1", "refreshToken=rotated; Path=/; HttpOnly"),
      )
      .mockResolvedValueOnce(
        refreshResponse("access-2", "refreshToken=newer; Path=/; HttpOnly"),
      );
    vi.stubGlobal("fetch", fetchMock);

    const cookie = "refreshToken=original";
    const firstHeaders = new Headers();
    const first = await getServerSession(
      new Request("https://app.test/chassis", { headers: { cookie } }),
      firstHeaders,
    );
    expect(first?.accessToken).toBe("access-1");

    const secondHeaders = new Headers();
    const second = await getServerSession(
      new Request("https://app.test/cpus", { headers: { cookie } }),
      secondHeaders,
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(second?.accessToken).toBe("access-2");
    expect(secondHeaders.get("set-cookie")).toContain("refreshToken=newer");
    expect(secondHeaders.get("set-cookie")).not.toContain(
      "refreshToken=rotated",
    );
  });

  it("does not keep a failed refresh as a signed-out session", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        refreshResponse("access", "refreshToken=rotated; Path=/; HttpOnly"),
      );
    vi.stubGlobal("fetch", fetchMock);

    const cookie = "refreshToken=flaky";
    const first = await getServerSession(
      new Request("https://app.test/cpus", { headers: { cookie } }),
    );
    expect(first).toBeNull();

    const second = await getServerSession(
      new Request("https://app.test/motherboards", { headers: { cookie } }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(second?.accessToken).toBe("access");
  });

  it("does not refresh the session for anonymous catalog and master-data reads", async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ items: [], totalCount: 0 }), {
          status: 200,
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const request = new Request("https://app.test/catalog/cpus", {
      headers: { cookie: "refreshToken=token-a" },
    });

    await serverGet(request, "/master-data/manufacturer");
    await serverCatalogQuery(
      request,
      "/catalog/cpu",
      { pageIndex: 0, pageSize: 20 },
      {},
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/master-data/manufacturer");
    expect(fetchMock.mock.calls[1]?.[0]).toContain("/api/catalog/cpu");
  });
});
