"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, ErrorText, Field, Page } from "@/components/ui";

export default function ResetPasswordPage() {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
    });
    if (error) setError(error.message);
    else setSent(true);
  }

  if (sent) return <Page title="Check your email"><p>If an account uses that email, we sent it a link to set a new password.</p></Page>;
  return (
    <Page narrow title="Reset password">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <ErrorText>{error}</ErrorText>
        <Button type="submit">Send reset link</Button>
      </form>
    </Page>
  );
}
