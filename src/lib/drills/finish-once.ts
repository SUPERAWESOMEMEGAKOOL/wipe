/** Wraps a function so that only the first call runs (stops a drill from finishing twice). */
export function finishOnce<A extends unknown[]>(fn: (...args: A) => void): ((...args: A) => void) & { done: () => boolean } {
  let called = false;
  const wrapped = (...args: A) => {
    if (called) return;
    called = true;
    fn(...args);
  };
  return Object.assign(wrapped, { done: () => called });
}
