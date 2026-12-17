# Show password and stronger passwords Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Eye button on every password box; capital + special character + 8 characters for new passwords.
**Architecture:** Rules as data in `src/lib/password.ts` (tested); one `PasswordField` client component used by the three pages.
**Tech Stack:** Next.js 16, React 19, Tailwind, Vitest (node environment: logic tests only).
**Spec:** `docs/superpowers/specs/2026-12-17-password-rules-design.md`

## Global Constraints
- Log in never checks the rules.
- Special character = anything that is not a letter, a number or whitespace. Capital = any uppercase letter (`\p{Lu}`).

## Review Focus
1. A password with a space but no symbol: space does not count as special (test in Task 1).
2. Accented capitals ("É") count as capitals (test in Task 1).
3. Eye button must not submit the form (`type="button"`).
4. Password managers still fill the field (keep `name`, `autoComplete`).

---

### Task 1: Password rules

**Files:** Create `src/lib/password.ts`, `src/lib/password.test.ts`
**Interfaces — Produces:** `PASSWORD_RULES: { id: "length" | "capital" | "special"; label: string; needs: string; test: (pw: string) => boolean }[]`; `passwordProblem(pw: string): string | null` → `"Your password needs " + needs + "."` for the first unmet rule, else null.
Labels: "At least 8 characters", "One capital letter", "One special character (like ! ? # @)". Needs: "at least 8 characters", "a capital letter", "a special character (like ! ? # @)".

- [ ] Tests: `"Abcdefg!"` → null; `"abcdefg!"` → "Your password needs a capital letter."; `"Abcdefgh"` and `"Abc defgh"` → special-character message; `"Ab!"` → length message; `"Édouard!"` → null.
- [ ] Run → FAIL; implement; run `npm test` → PASS; commit `feat: password rules (capital letter and special character)`.

### Task 2: PasswordField and the three pages

**Files:** Modify `src/components/ui.tsx` (or create `src/components/PasswordField.tsx`, client), `src/app/login/page.tsx`, `src/app/signup/page.tsx`, `src/app/update-password/page.tsx`
**Interfaces — Consumes:** `PASSWORD_RULES`, `passwordProblem`. **Produces:** `PasswordField({ label, rules?: boolean, ...input props })`.

- [ ] Build the field: eye toggle (`type="button"`, `aria-label` Show/Hide password, `aria-pressed`); with `rules`, a live checklist of `PASSWORD_RULES`.
- [ ] Log in: `PasswordField` without rules. Create account / Set a new password: with rules, label "Password" / "New password"; on submit, `passwordProblem` → `setError` and return before calling Supabase.
- [ ] `npx tsc --noEmit && npm run lint && npm test && npm run build` → clean; commit `feat: show-password button and checklist on password fields`.
