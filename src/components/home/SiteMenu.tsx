"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { clearLoadCache } from "@/lib/use-load";
import { Avatar } from "@/components/Avatar";
import { scrollToSection } from "./scroll-to-section";

export interface MenuItem {
  /** Leave out for a plain label (the user's name). */
  href?: string;
  label: string;
  /** For the name: the profile picture shown beside it (data URL), or null. */
  image?: string | null;
  /** A small dot, for something waiting (e.g. a checkpoint). */
  note?: string;
}

/** Signs out and starts the app again from the front page. */
export async function logOut() {
  await createClient().auth.signOut();
  clearLoadCache();
  // A full reload on purpose (not router.push): every page and its in-memory data start again as signed out.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/");
}

/** The signed-in user's email, read from the stored session (no network request). */
export function useEmail(): string | null {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    createClient().auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
  }, []);
  return email;
}

/** The three-line menu, top right. Opens a panel from the right; Esc, the backdrop or a link closes it. */
/** signedIn: null while unknown. Signed-out menus have no profile or Log out. */
export function SiteMenu({ items, signedIn, className = "" }: { items: MenuItem[]; signedIn: boolean | null; className?: string }) {
  const [open, setOpen] = useState(false);
  const email = useEmail();
  const first = useRef<HTMLAnchorElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const nameItem = items.find((i) => !i.href);
  const name = nameItem?.label;
  const links = items.filter((i): i is MenuItem & { href: string } => Boolean(i.href));
  const waiting = links.some((i) => i.note);

  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const bar = "absolute left-0 h-[1.5px] w-6 rounded bg-gray-900 transition-[transform,opacity] duration-300 ease-out";
  return (
    <div className={className}>
      <button
        ref={button}
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen((o) => !o)}
        className="relative z-30 grid h-10 w-10 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400"
      >
        <span className="relative block h-4 w-6">
          <span className={`${bar} top-0 ${open ? "translate-y-[7px] rotate-45" : ""}`} />
          <span className={`${bar} top-[7px] ${open ? "opacity-0" : ""}`} />
          <span className={`${bar} top-[14px] ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
        </span>
        {waiting && !open && <span aria-hidden className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gray-900" />}
      </button>

      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-20 bg-gray-900/10 transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <nav
        id="site-menu"
        aria-label="Menu"
        inert={!open}
        className={`fixed right-0 top-0 z-20 flex h-dvh w-[min(20rem,85vw)] flex-col gap-1 border-l border-gray-200 bg-white px-6 pb-6 pt-20 transition-[translate,box-shadow] duration-300 ease-[cubic-bezier(.2,.7,.2,1)] ${open ? "translate-x-0 shadow-xl" : "translate-x-full shadow-none"}`}
      >
        {signedIn && (
          <div className="mb-4 border-b border-gray-200 pb-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">Profile</p>
            {name && (
              <div className="mt-1 flex items-center gap-3">
                <Avatar src={nameItem?.image ?? null} size={36} />
                <p className="truncate text-lg font-medium text-gray-900">{name}</p>
              </div>
            )}
            <p className="truncate text-sm text-gray-700">{email ?? "Signed in"}</p>
          </div>
        )}
        {links.map((item, i) => (
          <Link
            key={item.href}
            ref={i === 0 ? first : undefined}
            href={item.href}
            onClick={(e) => { setOpen(false); if (scrollToSection(item.href)) e.preventDefault(); }}
            className="flex items-center justify-between rounded-md px-2 py-2.5 text-lg text-gray-900 hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400"
          >
            {item.label}
            {item.note && <span className="text-xs text-gray-500">{item.note}</span>}
          </Link>
        ))}
        {signedIn && <button
          type="button"
          onClick={logOut}
          className="mt-auto rounded-md px-2 py-2.5 text-left text-lg text-gray-600 hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400"
        >
          Log out
        </button>}
      </nav>
    </div>
  );
}
