import { afterEach, expect, test, vi } from "vitest";
import { checkConnection } from "./connection";
afterEach(() => {
  vi.unstubAllGlobals();
});
const url = "https://test.supabase.co",
  key = "sb_publishable_test";
test("rejects non-project destinations before sending keys", async () => {
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  await expect(checkConnection(url + ".invalid", key)).rejects.toThrow();
  expect(request).not.toHaveBeenCalled();
});
test.each([403, 404, 200])(
  "checks anonymous journal response %i",
  async (status) => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ external: { email: true } }))
        .mockResolvedValueOnce(Response.json({ code: "42501" }, { status })),
    );
    const result = checkConnection(url, key);
    if (status === 403) await expect(result).resolves.toBeUndefined();
    else await expect(result).rejects.toThrow();
  },
);
