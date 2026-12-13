"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { clearLoadCache } from "@/lib/use-load";
import { Button } from "./ui";

export function SignOutButton() {
  const router = useRouter();
  return (
    <Button
      variant="secondary"
      onClick={async () => {
        await createClient().auth.signOut();
        clearLoadCache();
        router.replace("/");
        router.refresh();
      }}
    >
      Log out
    </Button>
  );
}
