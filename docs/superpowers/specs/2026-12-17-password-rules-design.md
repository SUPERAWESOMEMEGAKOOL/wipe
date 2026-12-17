# Show password and stronger passwords — design

Owner request, 2026-12-17: users can click an eye to see the password they typed, and new passwords must include a special character and at least one capital letter.

## Why
Fewer typos in passwords people can't see, and stronger accounts.

## Design (approved)
- **Eye button** inside the password box on Log in, Create account and Set a new password. Click shows the password, click again hides it. Its label reads "Show password" / "Hide password" for screen readers.
- **Rules** (Create account and Set a new password only): at least 8 characters, one capital letter, one special character (anything that is not a letter, a number or a space).
- A **checklist** under the box ticks each rule off as the user types.
- If a rule is not met, the button still works; pressing it shows "Your password needs …" for the missing rule and sends nothing.
- **Log in has no rules**: accounts made before this change must still be able to log in.

## Approaches
1. **Shared password field and rule check, in the browser (chosen).** One component for all three pages; the rule list is plain data with tests.
2. Also turn on Supabase's password requirements. Real server-side enforcement, but its bundled option also demands a lowercase letter and a digit (more than asked); left to the owner as a dashboard setting.
3. Rules only on Create account. Leaves a way around them through "Forgot your password"; rejected.

## Non-goals
- No server-side enforcement in this change (see approach 2).
- No password strength meter beyond the three rules.
