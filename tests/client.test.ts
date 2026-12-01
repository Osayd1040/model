import { afterEach, expect, it, vi } from "vitest";
import { ApiError, request } from "../src/api";
afterEach(() => vi.unstubAllGlobals());
it("honors Retry-After without retrying an account/profile mutation", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(
      new Response(JSON.stringify({ error: "limit" }), {
        status: 429,
        headers: { "Retry-After": "25", "Content-Type": "application/json" },
      }),
    );
  vi.stubGlobal("fetch", fetch);
  try {
    await request("/api/private/profile", { method: "PUT", body: "{}" });
    throw new Error("expected 429");
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).retryAfter).toBe(25);
    expect((error as Error).message).toContain("25");
  }
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("preserves abort cancellation and reports network failures separately", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockRejectedValue(new DOMException("aborted", "AbortError")),
  );
  await expect(request("/api/private/profile")).rejects.toMatchObject({
    name: "AbortError",
  });
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network")));
  await expect(request("/api/talents")).rejects.toMatchObject({ status: 0 });
});
