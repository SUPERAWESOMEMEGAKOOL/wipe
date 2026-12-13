/** The parts of an image that preloading uses (a browser `Image`, or a fake in tests). */
interface PreloadImage {
  src: string;
  decode(): Promise<void>;
}

/** Images that have loaded and decoded in this page. */
const loaded = new Set<string>();

/**
 * Loads and decodes images before they are shown, so a timed task can start its clock only when
 * everything is on screen. Rejects if any image fails to load.
 */
export function preloadImages(urls: string[], create: () => PreloadImage = () => new Image()): Promise<void> {
  return Promise.all(urls.map((url) => {
    const img = create();
    img.src = url;
    return img.decode().then(() => { loaded.add(url); });
  })).then(() => undefined);
}

/** True when every image has already loaded, so it can be shown at once, with no loading step. */
export function areLoaded(urls: string[]): boolean {
  return urls.every((u) => loaded.has(u));
}
