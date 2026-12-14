"use client";

import { useCallback, useEffect, useRef } from "react";

/** setTimeout that is cleared when the component unmounts (e.g. the user moves to another tip). */
export function useLater() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(fn, ms);
    timers.current.push(t);
    return t;
  }, []);
}
