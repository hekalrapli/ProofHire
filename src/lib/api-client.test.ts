import { afterEach, expect, it, vi } from "vitest";
import { getErrorMessage, requestApi } from "./api-client";

afterEach(() => vi.unstubAllGlobals());

it("preserves cancellation while reading the response body", async () => {
  const controller = new AbortController();
  vi.stubGlobal("fetch", async () => ({
    ok: true,
    async json() {
      controller.abort();
      throw controller.signal.reason;
    },
  }));

  await expect(requestApi("/api/challenges", { signal: controller.signal }))
    .rejects.toMatchObject({ name: "AbortError" });
});

it("still reports malformed responses as request failures", async () => {
  vi.stubGlobal("fetch", async () => new Response("Not JSON"));

  await expect(requestApi("/api/challenges")).rejects.toThrow("Permintaan gagal. Coba lagi.");
});

it("keeps API messages but replaces the browser's network error", () => {
  expect(getErrorMessage(new Error("Rubrik sudah terkunci."), "Koneksi terputus.")).toBe("Rubrik sudah terkunci.");
  expect(getErrorMessage(new TypeError("Failed to fetch"), "Koneksi terputus.")).toBe("Koneksi terputus.");
});
