import { describe, expect, it } from "vitest";
import { MAX_ZOOM, centredPlacement, clampPlacement, coverScale, cropRect, zoomPlacement } from "./avatar-image";

const VIEW = 200;
const near = (got: number[], want: number[]) => got.forEach((v, i) => expect(v).toBeCloseTo(want[i], 6));

describe("cropper placement", () => {
  it("starts centred, just filling the frame (wide picture: centre square)", () => {
    const p = centredPlacement(400, 200, VIEW);
    expect(p.scale).toBe(1);
    near(cropRect(p, VIEW), [100, 0, 200]);
  });

  it("starts centred on a tall picture", () => {
    near(cropRect(centredPlacement(300, 500, VIEW), VIEW), [0, 100, 300]);
  });

  it("never lets an empty edge show when dragged too far", () => {
    const p = clampPlacement({ scale: 1, x: 50, y: -999 }, 400, 200, VIEW);
    expect(p.x).toBe(0);
    expect(p.y).toBe(0); // the picture is exactly as tall as the frame, so it cannot move up or down
    const q = clampPlacement({ scale: 1, x: -999, y: 0 }, 400, 200, VIEW);
    expect(q.x).toBe(-200);
  });

  it("keeps the zoom between 'just fills' and the maximum", () => {
    const min = coverScale(400, 200, VIEW);
    expect(clampPlacement({ scale: 0.1, x: 0, y: 0 }, 400, 200, VIEW).scale).toBe(min);
    expect(clampPlacement({ scale: 99, x: 0, y: 0 }, 400, 200, VIEW).scale).toBe(min * MAX_ZOOM);
  });

  it("zooms around the frame's centre", () => {
    const p = zoomPlacement(centredPlacement(200, 200, VIEW), 2, 200, 200, VIEW);
    // Twice as close: the frame shows the middle half of the picture.
    near(cropRect(p, VIEW), [50, 50, 100]);
  });

  it("keeps the centre when asked to zoom past the maximum", () => {
    const p = zoomPlacement(centredPlacement(200, 200, VIEW), 99, 200, 200, VIEW);
    const [x, y, side] = cropRect(p, VIEW);
    expect(x + side / 2).toBeCloseTo(100, 6);
    expect(y + side / 2).toBeCloseTo(100, 6);
  });
});
