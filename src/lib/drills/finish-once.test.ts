import { expect, test } from "vitest";
import { finishOnce } from "./finish-once";

test("the wrapped function runs only the first time", () => {
  const calls: number[] = [];
  const f = finishOnce((n: number) => calls.push(n));
  f(1);
  f(2);
  expect(calls).toEqual([1]);
  expect(f.done()).toBe(true);
});
