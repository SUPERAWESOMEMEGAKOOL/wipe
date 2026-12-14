import { describe, expect, it } from "vitest";
import { menuItems } from "./SiteHeader";

describe("menuItems", () => {
  it("puts Training between Statistics and Settings, linking to the front page's section", () => {
    const items = menuItems({ signedIn: true, name: "Sam", avatar: null, results: [] });
    const labels = items.filter((i) => i.href).map((i) => i.label);
    expect(labels.slice(-3)).toEqual(["Statistics", "Training", "Settings"]);
    expect(items.find((i) => i.label === "Training")?.href).toBe("/#training");
  });
});
