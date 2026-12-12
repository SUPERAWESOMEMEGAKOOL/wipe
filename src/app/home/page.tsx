"use client";

import { Page } from "@/components/ui";
import { SignOutButton } from "@/components/SignOutButton";

export default function HomePage() {
  return (
    <Page title="Home">
      <p>You are logged in.</p>
      <SignOutButton />
    </Page>
  );
}
