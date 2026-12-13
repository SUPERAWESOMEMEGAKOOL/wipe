"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  MAX_ZOOM, avatarFromCrop, centredPlacement, clampPlacement, coverScale, cropRect, zoomPlacement, type Placement,
} from "@/lib/avatar-image";
import { Button } from "@/components/ui";

/** Side of the crop frame on screen (pixels). */
const VIEW = 240;
/** How far one arrow-key press moves the picture (pixels). */
const STEP = 10;

/**
 * Crop a picture to a circle: drag to move it, use the slider to zoom. Then the user confirms
 * ("Use this picture") or cancels. `onConfirm` gets the cropped picture as a small JPEG data URL.
 */
export function AvatarCropper({ picture, busy, onConfirm, onCancel }: {
  picture: ImageBitmap;
  busy: boolean;
  onConfirm: (dataUrl: string) => void;
  onCancel: () => void;
}) {
  const { width: w, height: h } = picture;
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; from: Placement } | null>(null);
  const [p, setP] = useState<Placement>(() => centredPlacement(w, h, VIEW));
  const cover = coverScale(w, h, VIEW);

  // Draw the picture at its placement (sharp on high-density screens).
  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const dpr = Math.min(window.devicePixelRatio, 2);
    c.width = c.height = VIEW * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, VIEW, VIEW);
    g.imageSmoothingQuality = "high";
    g.drawImage(picture, p.x, p.y, w * p.scale, h * p.scale);
  }, [picture, p, w, h]);

  const move = (dx: number, dy: number, from = p) => setP(clampPlacement({ ...from, x: from.x + dx, y: from.y + dy }, w, h, VIEW));

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: p };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d && d.id === e.pointerId) move(e.clientX - d.x, e.clientY - d.y, d.from);
  };
  const onPointerUp = () => { drag.current = null; };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, [number, number]> = { ArrowLeft: [STEP, 0], ArrowRight: [-STEP, 0], ArrowUp: [0, STEP], ArrowDown: [0, -STEP] };
    const k = keys[e.key];
    if (!k) return;
    e.preventDefault();
    move(k[0], k[1]);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        role="group"
        aria-label="Picture crop: drag, or use the arrow keys, to move the picture"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="relative cursor-grab touch-none overflow-hidden rounded-md bg-gray-100 active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400"
        style={{ width: VIEW, height: VIEW }}
      >
        <canvas ref={canvas} aria-hidden className="h-full w-full" />
        {/* Dim everything outside the circle that becomes the profile picture. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgba(255,255,255,0.7)] ring-1 ring-gray-400" />
      </div>

      <label className="flex w-full max-w-60 items-center gap-3 text-sm text-gray-600">
        <span aria-hidden>−</span>
        <input
          type="range"
          aria-label="Zoom"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={p.scale / cover}
          onChange={(e) => setP(zoomPlacement(p, Number(e.target.value) * cover, w, h, VIEW))}
          className="w-full accent-gray-900"
        />
        <span aria-hidden>+</span>
      </label>

      <p className="text-sm text-gray-700">Use this as your profile picture?</p>
      <div className="flex gap-3">
        <Button type="button" disabled={busy} onClick={() => onConfirm(avatarFromCrop(picture, cropRect(p, VIEW)))}>
          {busy ? "Saving…" : "Use this picture"}
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
