import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Skip static files, images and the word lists.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|words/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|txt)$).*)"],
};
