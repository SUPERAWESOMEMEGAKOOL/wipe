"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, ErrorText, Field, Page } from "@/components/ui";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    const { error } = await createClient().auth.updateUser({ password });
    if (error) return setError(error.message);
    router.replace("/");
  }

  return (
    <Page narrow title="Set a new password">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="New password (at least 8 characters)" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <ErrorText>{error}</ErrorText>
        <Button type="submit">Save password</Button>
      </form>
    </Page>
  );
}
