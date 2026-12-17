/**
 * What a new password must have (Create account, Set a new password). Log in never checks these.
 * Matches Supabase's "Lowercase, uppercase letters, digits and symbols" setting (Authentication → Email),
 * which uses plain A–Z, a–z, 0–9 and these 32 symbols, so the checklist and Supabase never disagree.
 */
const SYMBOLS = `!"#$%&'()*+,-./:;<=>?@[\\]^_\`{|}~`;
const hasAny = (pw: string, chars: string) => [...pw].some((c) => chars.includes(c));

export const PASSWORD_RULES: {
  id: "length" | "lowercase" | "capital" | "number" | "symbol"; label: string; needs: string; test: (pw: string) => boolean;
}[] = [
  { id: "length", label: "At least 8 characters", needs: "at least 8 characters", test: (pw) => [...pw].length >= 8 },
  { id: "lowercase", label: "One lowercase letter", needs: "a lowercase letter", test: (pw) => /[a-z]/.test(pw) },
  { id: "capital", label: "One capital letter", needs: "a capital letter", test: (pw) => /[A-Z]/.test(pw) },
  { id: "number", label: "One number", needs: "a number", test: (pw) => /[0-9]/.test(pw) },
  { id: "symbol", label: "One symbol (like ! ? # @)", needs: "a symbol (like ! ? # @)", test: (pw) => hasAny(pw, SYMBOLS) },
];

/** The first rule the password misses, as a sentence, or null when it meets them all. */
export function passwordProblem(pw: string): string | null {
  const missing = PASSWORD_RULES.find((r) => !r.test(pw));
  return missing ? `Your password needs ${missing.needs}.` : null;
}
