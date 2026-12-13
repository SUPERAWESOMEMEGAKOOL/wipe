"use client";

import Link from "next/link";
import { logOut, type MenuItem } from "./SiteMenu";

const linkClass =
  "flex items-baseline gap-3 rounded-md px-2 py-2 -mx-2 text-gray-900 transition-colors hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400";

/**
 * The menu listed down the left of the front page on wide screens, in place of the three-line button:
 * the pages, and Log out. signedIn: null while unknown.
 */
export function SideNav({ items, signedIn, className = "" }: { items: MenuItem[]; signedIn: boolean | null; className?: string }) {
  return (
    <nav aria-label="Menu" className={`flex flex-col gap-1 ${className}`}>
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={linkClass}>
          <span>{item.label}</span>
          {item.note && <span className="text-xs text-gray-500">{item.note}</span>}
        </Link>
      ))}
      {signedIn && (
        <button type="button" onClick={logOut} className={`${linkClass} mt-3 text-left text-gray-600`}>Log out</button>
      )}
    </nav>
  );
}
