/** Longest name a user can set (characters). */
export const NAME_MAX = 40;

/**
 * The name to show for a signed-in user: the name they set (stored with their login, in
 * `user_metadata.name`), or else the part of their email before the @.
 */
export function displayName(user: { email?: string | null; user_metadata?: Record<string, unknown> | null }): string {
  const set = user.user_metadata?.name;
  if (typeof set === "string" && set.trim()) return set.trim().slice(0, NAME_MAX);
  const email = user.email ?? "";
  return email.includes("@") ? email.slice(0, email.indexOf("@")) : email || "You";
}
