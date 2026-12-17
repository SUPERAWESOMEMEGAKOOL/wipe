import { describe, expect, it } from "vitest";
import { passwordProblem } from "./password";

describe("passwordProblem", () => {
  it("accepts 8+ characters with a capital and a special character", () => {
    expect(passwordProblem("Abcdefg!")).toBeNull();
  });
  it("asks for a capital letter", () => {
    expect(passwordProblem("abcdefg!")).toBe("Your password needs a capital letter.");
  });
  it("asks for a special character; a space does not count", () => {
    const msg = "Your password needs a special character (like ! ? # @).";
    expect(passwordProblem("Abcdefgh")).toBe(msg);
    expect(passwordProblem("Abc defgh")).toBe(msg);
  });
  it("asks for 8 characters first", () => {
    expect(passwordProblem("Ab!")).toBe("Your password needs at least 8 characters.");
  });
  it("counts accented capitals", () => {
    expect(passwordProblem("Édouard!")).toBeNull();
  });
});
