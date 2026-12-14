import { describe, expect, it } from "vitest";
import { samePageSection } from "./scroll-to-section";

describe("samePageSection", () => {
  it("finds the section when the link points into the page already open", () => {
    expect(samePageSection("/#training", "/")).toBe("training");
  });
  it("leaves links to other pages, and plain links, to the router", () => {
    expect(samePageSection("/#training", "/stats")).toBeNull();
    expect(samePageSection("/stats", "/")).toBeNull();
  });
});
