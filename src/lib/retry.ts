/**
 * A request that never got an answer (the connection dropped for a moment), in each browser's words:
 * Chrome/Edge/Brave "Failed to fetch", Firefox "NetworkError when attempting to fetch resource", Safari
 * "Load failed". The app wraps these ("Could not …: TypeError: Failed to fetch"), so the message is searched.
 */
export function isNetworkError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  return /failed to fetch|networkerror|load failed|network request failed/i.test(msg);
}

/** The time between tries: a short blip is covered at once, a dropped connection gets a few seconds. */
export const RETRY_DELAYS_MS = [600, 1500, 3500] as const;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Runs `fn`, and if it fails because the network dropped, tries again after each delay. Errors the server
 * sent back (e.g. permission denied) are not retried. Only for work that is safe to repeat.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  { delaysMs = RETRY_DELAYS_MS, wait = sleep }: { delaysMs?: readonly number[]; wait?: (ms: number) => Promise<void> } = {},
): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= delaysMs.length || !isNetworkError(e)) throw e;
      await wait(delaysMs[i]);
    }
  }
}

/** What to show when saving still fails: plain words for a network failure, the message otherwise. */
export function friendlyError(e: unknown): string {
  if (isNetworkError(e)) return "Couldn't reach Wipe's server. Check your connection, then try again.";
  return e instanceof Error ? e.message : String(e);
}
