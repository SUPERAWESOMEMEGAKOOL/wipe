/** Side of the saved profile picture (pixels): small enough to keep in the profile (about 10 KB). */
export const AVATAR_SIZE = 160;
/** Largest picture file we accept from the device (bytes). */
export const AVATAR_MAX_FILE = 15 * 1024 * 1024;
/** The most the cropper can zoom in, as a multiple of "just fills the frame". */
export const MAX_ZOOM = 4;

/**
 * The picture's placement in a square crop frame of side `view` (pixels): `scale` (screen pixels per
 * picture pixel) and the picture's top-left corner (x, y) in the frame.
 */
export interface Placement { scale: number; x: number; y: number }

/** The scale at which a w×h picture just fills a square frame of side `view`. */
export function coverScale(w: number, h: number, view: number): number {
  return view / Math.min(w, h);
}

/** Keeps the picture covering the whole frame: no empty space may show at any edge. */
export function clampPlacement(p: Placement, w: number, h: number, view: number): Placement {
  const scale = Math.min(Math.max(p.scale, coverScale(w, h, view)), coverScale(w, h, view) * MAX_ZOOM);
  const clamp = (v: number, size: number) => Math.min(0, Math.max(view - size * scale, v));
  return { scale, x: clamp(p.x, w), y: clamp(p.y, h) };
}

/** The picture centred in the frame, just filling it. */
export function centredPlacement(w: number, h: number, view: number): Placement {
  const scale = coverScale(w, h, view);
  return { scale, x: (view - w * scale) / 2, y: (view - h * scale) / 2 };
}

/** Zooms to `scale`, keeping the frame's centre on the same spot of the picture. */
export function zoomPlacement(p: Placement, scale: number, w: number, h: number, view: number): Placement {
  const cover = coverScale(w, h, view);
  scale = Math.min(Math.max(scale, cover), cover * MAX_ZOOM); // limit first, so the centre stays put
  const c = view / 2;
  const k = scale / p.scale;
  return clampPlacement({ scale, x: c - (c - p.x) * k, y: c - (c - p.y) * k }, w, h, view);
}

/** The square of the picture (in picture pixels) that the frame shows: [x, y, side]. */
export function cropRect(p: Placement, view: number): [number, number, number] {
  return [(0 - p.x) / p.scale, (0 - p.y) / p.scale, view / p.scale];
}

/** Reads a picture file from the device. Throws a plain-language error if it is not one we can read. */
export async function readPicture(file: File): Promise<ImageBitmap> {
  if (!file.type.startsWith("image/")) throw new Error("That file is not a picture.");
  if (file.size > AVATAR_MAX_FILE) throw new Error("That picture is too large (15 MB at most).");
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error("This picture type cannot be read here. Try a JPEG or PNG.");
  }
}

/** Cuts the square [x, y, side] out of the picture and makes it a small JPEG data URL. */
export function avatarFromCrop(picture: ImageBitmap, [x, y, side]: [number, number, number]): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_SIZE;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff"; // transparent PNGs get a white background in the JPEG
  g.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
  g.imageSmoothingQuality = "high";
  g.drawImage(picture, x, y, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
  return canvas.toDataURL("image/jpeg", 0.85);
}
