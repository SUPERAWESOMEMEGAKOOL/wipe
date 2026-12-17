/** What a new password must have (Create account, Set a new password). Log in never checks these. */
export const PASSWORD_RULES: { id: "length" | "capital" | "special"; label: string; needs: string; test: (pw: string) => boolean }[] = [
  { id: "length", label: "At least 8 characters", needs: "at least 8 characters", test: (pw) => [...pw].length >= 8 },
  { id: "capital", label: "One capital letter", needs: "a capital letter", test: (pw) => /\p{Lu}/u.test(pw) },
  // A visible punctuation mark or symbol (all of !"#$%&'()*+,-./:;<=>?@[\]^_`{|}~ and others), not invisible marks.
  { id: "special", label: "One special character (like ! ? # @)", needs: "a special character (like ! ? # @)", test: (pw) => /[\p{P}\p{S}]/u.test(pw) },
];

/** The first rule the password misses, as a sentence, or null when it meets them all. */
export function passwordProblem(pw: string): string | null {
  const missing = PASSWORD_RULES.find((r) => !r.test(pw));
  return missing ? `Your password needs ${missing.needs}.` : null;
}
