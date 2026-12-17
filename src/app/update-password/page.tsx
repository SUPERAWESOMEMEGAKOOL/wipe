"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, ErrorText, Page } from "@/components/ui";
import { PasswordField } from "@/components/PasswordField";
import { passwordProblem } from "@/lib/password";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    const { error } = await createClient().auth.updateUser({ password });
    if (error) return setError(error.message);
    router.replace("/");
  }

  return (
    <Page narrow title="Set a new password">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <PasswordField label="New password" name="password" autoComplete="new-password" required rules />
        <ErrorText>{error}</ErrorText>
        <Button type="submit">Save password</Button>
      </form>
    </Page>
  );
}
