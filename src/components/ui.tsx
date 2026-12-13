import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Plain building blocks. Visual design comes later. */

export function Page({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 p-6">
      {title && <h1 className="text-2xl font-semibold">{title}</h1>}
      {children}
    </main>
  );
}

export function Button({ variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" }) {
  const look = variant === "primary" ? "bg-black text-white disabled:bg-gray-400" : "border border-gray-400 disabled:opacity-50";
  return <button className={`rounded px-4 py-2 ${look} ${className}`} {...props} />;
}

export function LinkButton({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  const look = variant === "primary" ? "bg-black text-white" : "border border-gray-400";
  return <Link href={href} className={`rounded px-4 py-2 text-center ${look}`}>{children}</Link>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="text-red-700">{children}</p>;
}

export function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1">
      <span>{label}</span>
      <input className="rounded border border-gray-400 px-3 py-2" {...props} />
    </label>
  );
}

export function Loading() {
  return <p className="text-gray-600">Loading…</p>;
}
