"use client";

import { useEffect } from "react";
import { attachScrollbarFade } from "./scrollbar-fade";

/** Shows scrollbars only while scrolling (see globals.css). Renders nothing. */
export function ScrollbarFade() {
  useEffect(() => attachScrollbarFade(document, document.documentElement), []);
  return null;
}
