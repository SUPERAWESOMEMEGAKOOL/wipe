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
