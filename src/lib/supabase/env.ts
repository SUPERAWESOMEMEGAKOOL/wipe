/** Returns a problem description, or null when the URL has the right shape (https://<project>.supabase.co). */
export function checkSupabaseUrl(url: string): string | null {
  if (!url.startsWith("https://")) return "NEXT_PUBLIC_SUPABASE_URL must start with https://";
  const path = url.replace(/^https:\/\/[^/]+/, "");
  if (path !== "" && path !== "/") {
    return "NEXT_PUBLIC_SUPABASE_URL must end at .supabase.co — remove anything after it (for example /rest/v1/).";
  }
  return null;
}

export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase is not set up. Copy .env.example to .env.local and fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  const problem = checkSupabaseUrl(url);
  if (problem) throw new Error(problem);
  return { url, key };
}
