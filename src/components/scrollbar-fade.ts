type Target = {
  addEventListener(type: "scroll", h: () => void, opts?: AddEventListenerOptions): void;
  removeEventListener(type: "scroll", h: () => void, opts?: EventListenerOptions): void;
};
type Root = { classList: { add(c: string): void; remove(c: string): void } };

/**
 * Adds the "scrolling" class to `root` while anything scrolls, and takes it off `ms` after the last scroll.
 * globals.css shows the scrollbars only while the class is on. Returns a function that stops it.
 */
export function attachScrollbarFade(target: Target, root: Root, ms = 1000): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onScroll = () => {
    root.classList.add("scrolling");
    clearTimeout(timer);
    timer = setTimeout(() => root.classList.remove("scrolling"), ms);
  };
  // Capture, so scrolling inside any box (not only the page) counts too.
  target.addEventListener("scroll", onScroll, { capture: true, passive: true });
  return () => {
    clearTimeout(timer);
    target.removeEventListener("scroll", onScroll, { capture: true });
  };
}
