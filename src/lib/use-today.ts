"use client";

import { useEffect, useState } from "react";
import { msUntilTomorrow } from "@/lib/engine/today-fill";

/**
 * The current time for "today" counts, kept up to date: it changes at local midnight and whenever the tab
 * is shown again, and calls `refresh` then (to reload the data). Without this, a page left open overnight
 * still shows yesterday's count.
 */
export function useToday(refresh: () => void): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => { setNow(new Date()); refresh(); };
    const schedule = () => {
      clearTimeout(timer);
      // A second past midnight, so the new day has surely begun.
      timer = setTimeout(() => { update(); schedule(); }, msUntilTomorrow(new Date()) + 1000);
    };
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      update();
      schedule(); // timers can be delayed while the tab or computer sleeps
    };
    schedule();
    document.addEventListener("visibilitychange", onShow);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", onShow); };
  }, [refresh]);
  return now;
}
