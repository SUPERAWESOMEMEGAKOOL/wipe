"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { NAME_MAX } from "@/lib/display-name";
import { Button, ErrorText, Field, Page, linkClass } from "@/components/ui";
import { PasswordField } from "@/components/PasswordField";
import { passwordProblem } from "@/lib/password";

export default function SignUpPage() {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const problem = passwordProblem(String(form.get("password")));
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.signUp({
      email: String(form.get("email")),
      password: String(form.get("password")),
      // The name is kept with the login (user metadata), so the menu can show it without another request.
      options: { emailRedirectTo: `${window.location.origin}/auth/callback`, data: { name: String(form.get("name") ?? "").trim() } },
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  if (sent) {
    return (
      <Page narrow title="Check your email">
        <p>We sent you a link. Click it to confirm your account, then you can start your baseline test.</p>
      </Page>
    );
  }
  return (
    <Page narrow title="Create account">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Name" name="name" autoComplete="nickname" maxLength={NAME_MAX} required />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <PasswordField label="Password" name="password" autoComplete="new-password" required rules />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create account"}</Button>
      </form>
      <p className="text-sm text-gray-600">Already have an account? <Link className={linkClass} href="/login">Log in</Link></p>
    </Page>
  );
}
