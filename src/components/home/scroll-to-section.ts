/**
 * Menu links like "/#training" point to a section of the front page. Clicked while already on that page, the
 * browser does nothing when the address already ends in #training (it was clicked before), so menus scroll
 * there themselves.
 */

/** The section's id when `href` points into the page at `pathname`, else null. */
export function samePageSection(href: string, pathname: string): string | null {
  const hash = href.indexOf("#");
  if (hash < 0) return null;
  const path = href.slice(0, hash) || pathname;
  return path === pathname ? href.slice(hash + 1) || null : null;
}

/**
 * For a menu link's onClick: scrolls to the section and returns true when the link points into this page
 * (the caller then stops the normal navigation). Jumps instead of gliding when motion is reduced.
 */
export function scrollToSection(href: string): boolean {
  const id = samePageSection(href, window.location.pathname);
  const el = id ? document.getElementById(id) : null;
  if (!el) return false;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  if (window.location.hash !== `#${id}`) history.replaceState(history.state, "", `#${id}`);
  return true;
}
