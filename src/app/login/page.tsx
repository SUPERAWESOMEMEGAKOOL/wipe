"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { clearLoadCache } from "@/lib/use-load";
import { Button, ErrorText, Field, Page, linkClass } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setBusy(false);
    if (error) return setError(error.message);
    clearLoadCache();
    router.replace("/");
    router.refresh();
  }

  return (
    <Page narrow title="Log in">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy}>{busy ? "Logging in…" : "Log in"}</Button>
      </form>
      <div className="flex flex-col gap-2 text-sm text-gray-600">
        <p><Link className={linkClass} href="/reset-password">Forgot your password?</Link></p>
        <p>New to Wipe? <Link className={linkClass} href="/signup">Create an account</Link></p>
      </div>
    </Page>
  );
}
