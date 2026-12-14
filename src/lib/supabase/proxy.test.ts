import { describe, expect, it } from "vitest";
import { isPublicPath } from "./proxy";

describe("isPublicPath", () => {
  it("lets signed-out visitors read the training guides", () => {
    expect(isPublicPath("/training/typing")).toBe(true);
  });
  it("keeps the rest of the app behind sign-in", () => {
    expect(isPublicPath("/stats")).toBe(false);
    expect(isPublicPath("/trainingx")).toBe(false);
    expect(isPublicPath("/")).toBe(true);
  });
});
