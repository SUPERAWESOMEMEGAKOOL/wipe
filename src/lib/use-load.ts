"use client";

import { useCallback, useEffect, useState } from "react";

/** Loads data once on mount (and again on reload()). */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    load().then(
      (d) => live && setData(d),
      (e: Error) => live && setError(e.message),
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load is called once per version
  }, [version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, reload };
}
