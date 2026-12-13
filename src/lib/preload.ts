/** The parts of an image that preloading uses (a browser `Image`, or a fake in tests). */
interface PreloadImage {
  src: string;
  decode(): Promise<void>;
}

/**
 * Loads and decodes images before they are shown, so a timed task can start its clock only when
 * everything is on screen. Rejects if any image fails to load.
 */
export function preloadImages(urls: string[], create: () => PreloadImage = () => new Image()): Promise<void> {
  return Promise.all(urls.map((url) => {
    const img = create();
    img.src = url;
    return img.decode();
  })).then(() => undefined);
}
