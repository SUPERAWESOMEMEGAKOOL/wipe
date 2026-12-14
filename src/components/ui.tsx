import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { SiteHeader } from "./SiteHeader";

/**
 * The building blocks every page uses, in the front page's look: white and grey, thin borders,
 * small uppercase labels. Colour is kept for meaning (errors, Snap's go/stop).
 */

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-400";

/** A page: the site header, then a centred column. */
/** narrow: a slimmer column, for short forms (log in, sign up). */
/** narrow: forms; wide: the training guides (a full keyboard beside the arrows). */
export function Page({ title, label, narrow, wide, children }: { title?: string; label?: string; narrow?: boolean; wide?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col text-gray-900">
      <SiteHeader />
      <main className={`mx-auto flex w-full ${narrow ? "max-w-sm" : wide ? "max-w-5xl" : "max-w-xl"} flex-1 flex-col gap-6 px-5 pb-16 pt-2 md:pt-6`}>
        {(title || label) && (
          <div className="flex flex-col gap-1">
            {label && <Label>{label}</Label>}
            {title && <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

/** A small uppercase label, like the skill names on the front page. */
export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500 ${className}`}>{children}</span>;
}

/** A white box with a thin border, like the skill boxes. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-col gap-2 rounded-md border border-gray-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

const LOOK = {
  primary: "bg-gray-900 text-white hover:bg-gray-700 disabled:bg-gray-300 disabled:text-white",
  secondary: "border border-gray-200 bg-white text-gray-900 hover:border-gray-400 disabled:text-gray-400 disabled:hover:border-gray-200",
} as const;
const BUTTON = `inline-flex items-center justify-center rounded-md px-4 py-2.5 text-center transition-colors duration-150 disabled:cursor-not-allowed ${focus}`;

export function Button({ variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary"; ref?: Ref<HTMLButtonElement> }) {
  return <button className={`${BUTTON} ${LOOK[variant]} ${className}`} {...props} />;
}

export function LinkButton({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  return <Link href={href} className={`${BUTTON} ${LOOK[variant]}`}>{children}</Link>;
}

/** A row of buttons. */
export function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-3">{children}</div>;
}

/** A plain text link. */
export const linkClass = `rounded text-gray-900 underline decoration-gray-300 underline-offset-4 transition-colors hover:decoration-gray-900 ${focus}`;

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{children}</p>;
}

/** Quieter text: hints, notes, counts. */
export function Muted({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-sm text-gray-500 ${className}`}>{children}</p>;
}

export const inputClass = "rounded-md border border-gray-200 bg-white px-3 py-2.5 text-gray-900 outline-none transition-colors duration-150 placeholder:text-gray-400 focus:border-gray-500";

export function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <input className={inputClass} {...props} />
    </label>
  );
}

/** Table cells in the house style (header row in small uppercase). */
export const tableClass = "w-full text-left text-sm [&_th]:pb-2 [&_th]:text-[11px] [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-gray-500 [&_td]:border-t [&_td]:border-gray-100 [&_td]:py-2";

/** A numbered list in a box (today's plan, a session's rounds). Done items are struck through. */
export function NumberedList({ items }: { items: { text: ReactNode; done?: boolean }[] }) {
  return (
    <ol className="flex flex-col divide-y divide-gray-100 rounded-md border border-gray-200 bg-white shadow-sm">
      {items.map((item, i) => (
        <li key={i} className={`flex items-center gap-4 px-4 py-3 ${item.done ? "text-gray-400 line-through" : ""}`}>
          <span className="w-5 shrink-0 text-[11px] font-medium tabular-nums tracking-[0.14em] text-gray-400">{String(i + 1).padStart(2, "0")}</span>
          <span>{item.text}</span>
        </li>
      ))}
    </ol>
  );
}

/** A choice row (radio or checkbox) in a settings box. */
export function Choice({ children, ...props }: { children: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 -mx-2 hover:bg-gray-50">
      <input className="h-4 w-4" {...props} />
      <span>{children}</span>
    </label>
  );
}

export function Loading() {
  return <p className="text-sm text-gray-400">Loading…</p>;
}
