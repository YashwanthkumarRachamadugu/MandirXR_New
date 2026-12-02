import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "../lib/api";

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

describe("API requests", () => {
  it("attaches the token and shares concurrent reads with independent response bodies", async () => {
    localStorage.setItem("mandir_auth_user", JSON.stringify({ token: "test-token" }));
    const fetcher = vi.fn(async (_url: string, _options: RequestInit) => new Response(JSON.stringify({ value: 1 })));
    vi.stubGlobal("fetch", fetcher);
    const responses = await Promise.all([apiFetch("/api/models"), apiFetch("/api/models")]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect((fetcher.mock.calls[0][1].headers as Headers).get("Authorization")).toBe("Bearer test-token");
    expect(await Promise.all(responses.map(r => r.json()))).toEqual([{ value: 1 }, { value: 1 }]);
  });

  it("rejects failed writes instead of reporting success", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "Not allowed" }), { status: 403 })));
    await expect(apiFetch("/api/models", { method: "POST" })).rejects.toThrow("Not allowed");
  });

  it("does not deduplicate writes", async () => {
    const fetcher = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetcher);
    await Promise.all([apiFetch("/api/cart", { method: "POST" }), apiFetch("/api/cart", { method: "POST" })]);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
