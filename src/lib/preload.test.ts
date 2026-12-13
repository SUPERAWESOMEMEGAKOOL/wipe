import { expect, test } from "vitest";
import { preloadImages } from "./preload";

/** A fake image: decode() resolves (or rejects) when the test says so. */
function fakeImages() {
  const made: { src: string; settle: (ok: boolean) => void }[] = [];
  const create = () => {
    let settle: (ok: boolean) => void = () => {};
    const done = new Promise<void>((resolve, reject) => { settle = (ok) => (ok ? resolve() : reject(new Error("load failed"))); });
    const img = { src: "", decode: () => done };
    made.push({ get src() { return img.src; }, settle: (ok) => settle(ok) });
    return img;
  };
  return { made, create };
}

test("resolves only after every image has loaded and decoded", async () => {
  const f = fakeImages();
  let ready = false;
  const p = preloadImages(["/a.jpeg", "/b.jpeg"], f.create).then(() => { ready = true; });
  expect(f.made.map((m) => m.src)).toEqual(["/a.jpeg", "/b.jpeg"]);
  f.made[0].settle(true);
  await Promise.resolve();
  expect(ready).toBe(false);
  f.made[1].settle(true);
  await p;
  expect(ready).toBe(true);
});

test("rejects when an image fails to load", async () => {
  const f = fakeImages();
  const p = preloadImages(["/a.jpeg", "/b.jpeg"], f.create);
  f.made[0].settle(true);
  f.made[1].settle(false);
  await expect(p).rejects.toThrow("load failed");
});

import { areLoaded } from "./preload";

test("remembers which images have loaded, so a puzzle can be shown at once without a loading flash", async () => {
  const f = fakeImages();
  expect(areLoaded(["/c.jpeg", "/d.jpeg"])).toBe(false);
  const p = preloadImages(["/c.jpeg", "/d.jpeg"], f.create);
  f.made[0].settle(true);
  await Promise.resolve();
  expect(areLoaded(["/c.jpeg", "/d.jpeg"])).toBe(false);
  f.made[1].settle(true);
  await p;
  expect(areLoaded(["/c.jpeg", "/d.jpeg"])).toBe(true);
  expect(areLoaded(["/c.jpeg", "/e.jpeg"])).toBe(false);
});

test("a failed image is not remembered as loaded", async () => {
  const f = fakeImages();
  const p = preloadImages(["/f.jpeg"], f.create);
  f.made[0].settle(false);
  await expect(p).rejects.toThrow();
  expect(areLoaded(["/f.jpeg"])).toBe(false);
});
