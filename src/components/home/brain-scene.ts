import {
  BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PerspectiveCamera, Plane, Points, PointsMaterial,
  Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";
import { ANCHORS, brainPlexus, brainSolids, type AnchorName } from "./brain-mesh";

/** A soft round dot, so points are circles rather than squares. */
function dotTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.55, "rgba(255,255,255,1)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const geometryOf = (positions: Float32Array) => new BufferGeometry().setAttribute("position", new BufferAttribute(positions, 3));

/** How far the camera sits: larger means a smaller brain on screen. */
const DISTANCE = 6.4;

export interface BrainScene {
  /** Slows the spin while the skills are shown, so the lines are easy to follow. */
  setFocused(focused: boolean): void;
  /** How full the brain is (0–1): it fills from the bottom like a glass, and darkens where it is full. */
  setFill(fraction: number): void;
  /** True if the point (in canvas pixels) is over the brain. */
  hits(x: number, y: number): boolean;
  dispose(): void;
}

/**
 * Renders the spinning brain into `canvas` and reports, every frame, where each skill's anchor is on
 * screen (canvas pixels), so the lines can follow the brain as it turns. Only opacity/transform-free
 * WebGL work happens per frame; React is not re-rendered.
 */
export function createBrainScene(
  canvas: HTMLCanvasElement,
  opts: { reducedMotion: boolean; onFrame: (anchors: Record<AnchorName, { x: number; y: number; front: boolean }>) => void },
): BrainScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.localClippingEnabled = true;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.15, DISTANCE);
  camera.lookAt(0, -0.05, 0);

  // The brain as a network: grey lines, darker points, a few larger nodes. No lighting needed.
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const plexus = brainPlexus(small ? 0.75 : 1);
  const dot = dotTexture();
  const geometries = [geometryOf(plexus.lines), geometryOf(plexus.points), geometryOf(plexus.nodes)];
  // The fill level is a flat surface in world space, so it stays level while the brain turns.
  // Below it: the filled look (darker, stronger). Above it: the usual grey network.
  const emptyPart = new Plane(new Vector3(0, 1, 0), 0); // keeps y >= -constant
  const fullPart = new Plane(new Vector3(0, -1, 0), 0); // keeps y <= constant
  const materials = [
    new LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0.42, depthWrite: false, clippingPlanes: [emptyPart] }),
    new PointsMaterial({ color: 0x374151, size: 0.024, map: dot, transparent: true, alphaTest: 0.1, depthWrite: false, clippingPlanes: [emptyPart] }),
    new PointsMaterial({ color: 0x111827, size: 0.05, map: dot, transparent: true, alphaTest: 0.1, depthWrite: false, clippingPlanes: [emptyPart] }),
    new LineBasicMaterial({ color: 0x111827, transparent: true, opacity: 0.85, depthWrite: false, clippingPlanes: [fullPart] }),
    new PointsMaterial({ color: 0x0b0f19, size: 0.034, map: dot, transparent: true, alphaTest: 0.1, depthWrite: false, clippingPlanes: [fullPart] }),
    new PointsMaterial({ color: 0x030712, size: 0.062, map: dot, transparent: true, alphaTest: 0.1, depthWrite: false, clippingPlanes: [fullPart] }),
  ] as const;
  const brain = new Group();
  brain.rotation.x = 0.12; // a little tilt so the top shows
  brain.add(new LineSegments(geometries[0], materials[0]));
  brain.add(new Points(geometries[1], materials[1]));
  brain.add(new Points(geometries[2], materials[2]));
  // The filled part: the brain's own shape as a soft grey volume below the level. Both sides of each
  // surface are drawn, so the open top (where the level cuts it) reads as the liquid's surface.
  const solids = brainSolids();
  const fillMaterial = new MeshBasicMaterial({
    color: 0x6b7280, transparent: true, opacity: 0.22, side: DoubleSide, depthWrite: false, clippingPlanes: [fullPart],
  });
  for (const g of solids) brain.add(new Mesh(g, fillMaterial));
  brain.add(new LineSegments(geometries[0], materials[3]));
  brain.add(new Points(geometries[1], materials[4]));
  brain.add(new Points(geometries[2], materials[5]));

  // Empty and full heights, with room for the tilt (which moves points up and down a little as it turns).
  let minY = Infinity, maxY = -Infinity;
  for (let i = 1; i < plexus.points.length; i += 3) { minY = Math.min(minY, plexus.points[i]); maxY = Math.max(maxY, plexus.points[i]); }
  const empty = minY - 0.15, full = maxY + 0.15;
  let fillTarget = empty;
  let fillLevel = empty;
  const setLevel = (y: number) => { fillLevel = y; fullPart.constant = y; emptyPart.constant = -y; };
  setLevel(empty);
  scene.add(brain);

  let width = 0, height = 0;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (r.width === width && r.height === height) return;
    width = r.width; height = r.height;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    // Keep the whole brain in view on narrow (portrait) screens.
    camera.position.z = camera.aspect < 1 ? DISTANCE / Math.max(0.55, camera.aspect) : DISTANCE;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let speed = opts.reducedMotion ? 0 : 0.28; // radians per second
  let target = speed;
  let last = performance.now();
  let frame = 0;
  const v = new Vector3();
  const centre = new Vector3();
  const names = Object.keys(ANCHORS) as AnchorName[];
  brain.rotation.y = -0.5;

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); // time-based, so the spin is smooth at any frame rate
    last = now;
    speed += (target - speed) * Math.min(1, dt * 4);
    brain.rotation.y += speed * dt;
    if (fillLevel !== fillTarget) {
      // Rises gently to the new level (at once with reduced motion).
      const next = opts.reducedMotion ? fillTarget : fillLevel + (fillTarget - fillLevel) * Math.min(1, dt * 1.8);
      setLevel(Math.abs(next - fillTarget) < 0.001 ? fillTarget : next);
    }
    renderer.render(scene, camera);

    brain.updateMatrixWorld();
    brain.getWorldPosition(centre);
    const out = {} as Record<AnchorName, { x: number; y: number; front: boolean }>;
    for (const n of names) {
      v.copy(ANCHORS[n]).applyMatrix4(brain.matrixWorld);
      const front = v.z - centre.z > -0.05; // facing the camera
      v.project(camera);
      out[n] = { x: (v.x * 0.5 + 0.5) * width, y: (-v.y * 0.5 + 0.5) * height, front };
    }
    opts.onFrame(out);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return {
    setFill(fraction) {
      fillTarget = empty + (full - empty) * Math.max(0, Math.min(1, fraction));
    },
    setFocused(focused) {
      if (!opts.reducedMotion) target = focused ? 0.07 : 0.28;
    },
    hits(x, y) {
      // An ellipse around the brain's outline on screen: cheap, and forgiving at the edges.
      v.set(0, -0.05, 0).project(camera);
      const cx = (v.x * 0.5 + 0.5) * width, cy = (-v.y * 0.5 + 0.5) * height;
      v.set(0.8, 0, 0).project(camera);
      const rx = Math.abs((v.x * 0.5 + 0.5) * width - cx);
      const ry = rx * 0.75;
      return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      geometries.forEach((g) => g.dispose());
      solids.forEach((g) => g.dispose());
      fillMaterial.dispose();
      materials.forEach((m) => m.dispose());
      dot.dispose();
      renderer.dispose();
    },
  };
}
