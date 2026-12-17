import { describe, expect, it } from "vitest";
import { PASSWORD_RULES, passwordProblem } from "./password";

// Matches Supabase's "Lowercase, uppercase letters, digits and symbols" requirement, so a password the
// checklist accepts is never turned down by Supabase.
describe("passwordProblem", () => {
  it("accepts 8+ characters with a lowercase letter, a capital, a number and a symbol", () => {
    expect(passwordProblem("Abcdef1!")).toBeNull();
  });
  it("asks for 8 characters first", () => {
    expect(passwordProblem("Ab1!")).toBe("Your password needs at least 8 characters.");
  });
  it("asks for a lowercase letter", () => {
    expect(passwordProblem("ABCDEF1!")).toBe("Your password needs a lowercase letter.");
  });
  it("asks for a capital letter", () => {
    expect(passwordProblem("abcdef1!")).toBe("Your password needs a capital letter.");
  });
  it("asks for a number", () => {
    expect(passwordProblem("Abcdefg!")).toBe("Your password needs a number.");
  });
  it("asks for a symbol; a space does not count", () => {
    const msg = "Your password needs a symbol (like ! ? # @).";
    expect(passwordProblem("Abcdefg1")).toBe(msg);
    expect(passwordProblem("Abc defg1")).toBe(msg);
  });
  it("counts only the symbols Supabase counts (all 32 keyboard symbols, not £ or €)", () => {
    for (const c of `!"#$%&'()*+,-./:;<=>?@[\\]^_\`{|}~`) expect(passwordProblem(`Abcdef1${c}`)).toBeNull();
    expect(passwordProblem("Abcdef1£")).toBe("Your password needs a symbol (like ! ? # @).");
    expect(passwordProblem("Abcdef1€")).toBe("Your password needs a symbol (like ! ? # @).");
  });
  it("counts only A–Z as capitals, like Supabase", () => {
    expect(passwordProblem("Édouard1!")).toBe("Your password needs a capital letter.");
  });
  it("lists the five rules in checklist order", () => {
    expect(PASSWORD_RULES.map((r) => r.id)).toEqual(["length", "lowercase", "capital", "number", "symbol"]);
  });
});
