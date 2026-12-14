"use client";

import { useCallback, useEffect, useState } from "react";
import { friendlyError, withRetry } from "./retry";

/**
 * Data from earlier visits, by key, so a page opened again shows at once instead of "Loading…".
 * Kept in memory only (gone on a full page load) and cleared on sign-in and sign-out.
 */
const cache = new Map<string, unknown>();
/** Loads still running, by key, so a page opened during a prefetch waits for it instead of starting another. */
const inflight = new Map<string, Promise<unknown>>();

export function clearLoadCache() {
  cache.clear();
  inflight.clear();
}

/** Forgets one key's data, so the next visit loads it again (e.g. after the user changes their name). */
export function forgetLoad(key: string) {
  cache.delete(key);
  inflight.delete(key);
}

function run<T>(key: string, load: () => Promise<T>): Promise<T> {
  // Loads only read, so a dropped connection is simply tried again.
  const p: Promise<T> = withRetry(load).then(
    (d) => {
      // Skip if the cache was cleared meanwhile (e.g. signed out), so one user's data never shows for another.
      if (inflight.get(key) === p) { cache.set(key, d); inflight.delete(key); }
      return d;
    },
    (e) => {
      if (inflight.get(key) === p) inflight.delete(key);
      throw e;
    },
  );
  inflight.set(key, p);
  return p;
}

/** Loads a page's data in the background (if not already loaded), so the page opens straight away. */
export function prefetchLoad<T>(key: string, load: () => Promise<T>) {
  if (cache.has(key) || inflight.has(key)) return;
  run(key, load).catch(() => {});
}

/**
 * Loads data once on mount (and again on reload()). While a reload runs, the old data stays; each
 * successful load gives a new object, so `data !== oldData` means the reload has finished.
 *
 * With a key, the page shows the data from the last visit (or a prefetch) at once and refreshes it in
 * the background. `fresh` is false until that refresh arrives: anything that starts a drill or a
 * session must wait for it, so it never acts on out-of-date levels.
 */
export function useLoad<T>(load: () => Promise<T>, key?: string) {
  const [data, setData] = useState<T | null>(() => (key !== undefined && cache.has(key) ? (cache.get(key) as T) : null));
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [loadedVersion, setLoadedVersion] = useState(-1);

  useEffect(() => {
    let live = true;
    const started = inflight.get(key ?? "") as Promise<T> | undefined;
    // A prefetch that is still running is as fresh as a new load.
    const p = key === undefined ? withRetry(load) : version === 0 && started ? started : run(key, load);
    p.then(
      (d) => { if (live) { setData(d); setError(""); setLoadedVersion(version); } },
      (e: Error) => live && setError(friendlyError(e)),
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load is called once per version; key never changes for a page
  }, [version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, reload, fresh: loadedVersion === version };
}
