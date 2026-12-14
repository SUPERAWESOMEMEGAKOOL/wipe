"use client";

import Link from "next/link";
import { logOut, type MenuItem } from "./SiteMenu";
import { Avatar } from "@/components/Avatar";
import { scrollToSection } from "./scroll-to-section";

const linkClass =
  "flex items-baseline gap-3 rounded-md px-3 py-2.5 -mx-3 text-xl text-gray-900 transition-colors hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400";

/**
 * The menu listed down the left of the front page on wide screens, in place of the three-line button:
 * the user's name (a plain label), the pages, and Log out. signedIn: null while unknown.
 */
export function SideNav({ items, signedIn, className = "" }: { items: MenuItem[]; signedIn: boolean | null; className?: string }) {
  return (
    <nav aria-label="Menu" className={`flex flex-col gap-1.5 ${className}`}>
      {items.map((item) =>
        item.href ? (
          <Link key={item.href} href={item.href} className={linkClass} onClick={(e) => { if (item.href && scrollToSection(item.href)) e.preventDefault(); }}>
            <span>{item.label}</span>
            {item.note && <span className="text-sm text-gray-500">{item.note}</span>}
          </Link>
        ) : (
          <div key={`label-${item.label}`} className="mb-2 flex items-center gap-3 py-2.5">
            <Avatar src={item.image ?? null} size={44} />
            <p className="min-w-0 truncate text-2xl font-semibold tracking-tight text-gray-900">{item.label}</p>
          </div>
        ),
      )}
      {signedIn && (
        <button type="button" onClick={logOut} className={`${linkClass} mt-4 text-left text-gray-600`}>Log out</button>
      )}
    </nav>
  );
}
