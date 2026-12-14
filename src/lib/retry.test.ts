import { describe, expect, it, vi } from "vitest";
import { friendlyError, isNetworkError, withRetry } from "./retry";

const net = () => new Error("Could not load today's score: TypeError: Failed to fetch");

describe("isNetworkError", () => {
  it("knows each browser's words for a request that never got an answer", () => {
    expect(isNetworkError(net())).toBe(true);
    expect(isNetworkError(new TypeError("NetworkError when attempting to fetch resource."))).toBe(true); // Firefox
    expect(isNetworkError(new TypeError("Load failed"))).toBe(true); // Safari
    expect(isNetworkError(new Error("Could not save this run: permission denied"))).toBe(false);
  });
});

describe("withRetry", () => {
  const wait = vi.fn(async () => {});

  it("tries again after a network failure, and returns the first success", async () => {
    wait.mockClear();
    const fn = vi.fn().mockRejectedValueOnce(net()).mockRejectedValueOnce(net()).mockResolvedValue("ok");
    await expect(withRetry(fn, { delaysMs: [500, 1500, 4000], wait })).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
    expect(wait.mock.calls).toEqual([[500], [1500]]);
  });

  it("gives up after the last delay and throws the last error", async () => {
    const fn = vi.fn().mockRejectedValue(net());
    await expect(withRetry(fn, { delaysMs: [1, 1], wait })).rejects.toThrow("Failed to fetch");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("does not retry an error the server sent back", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("Could not save this run: permission denied"));
    await expect(withRetry(fn, { delaysMs: [1, 1], wait })).rejects.toThrow("permission denied");
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("friendlyError", () => {
  it("says a network failure in plain words, and leaves other messages alone", () => {
    expect(friendlyError(net())).toBe("Couldn't reach Wipe's server. Check your connection, then try again.");
    expect(friendlyError(new Error("Could not save this run: permission denied"))).toBe("Could not save this run: permission denied");
  });
});
