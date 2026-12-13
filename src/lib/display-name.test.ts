import { describe, expect, it } from "vitest";
import { NAME_MAX, displayName } from "./display-name";

describe("displayName", () => {
  it("uses the name the user set, trimmed", () => {
    expect(displayName({ email: "sam@example.com", user_metadata: { name: "  Sam  " } })).toBe("Sam");
  });
  it("falls back to the email before the @ when no name is set", () => {
    expect(displayName({ email: "sam.lee@example.com", user_metadata: {} })).toBe("sam.lee");
    expect(displayName({ email: "sam.lee@example.com", user_metadata: { name: "   " } })).toBe("sam.lee");
  });
  it("cuts very long names", () => {
    expect(displayName({ email: "a@b.c", user_metadata: { name: "x".repeat(100) } })).toHaveLength(NAME_MAX);
  });
  it("never returns an empty string", () => {
    expect(displayName({ email: null, user_metadata: null })).toBe("You");
  });
});
