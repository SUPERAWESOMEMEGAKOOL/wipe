import {
  BufferAttribute, BufferGeometry, CanvasTexture, Group, LineBasicMaterial, LineSegments, PerspectiveCamera, Points, PointsMaterial,
  Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";
import { ANCHORS, brainPlexus, type AnchorName } from "./brain-mesh";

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

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.15, DISTANCE);
  camera.lookAt(0, -0.05, 0);

  // The brain as a network: grey lines, darker points, a few larger nodes. No lighting needed.
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const plexus = brainPlexus(small ? 0.75 : 1);
  const dot = dotTexture();
  const geometries = [geometryOf(plexus.lines), geometryOf(plexus.points), geometryOf(plexus.nodes)];
  const materials = [
    new LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0.42, depthWrite: false }),
    new PointsMaterial({ color: 0x374151, size: 0.024, map: dot, transparent: true, alphaTest: 0.1, depthWrite: false }),
    new PointsMaterial({ color: 0x111827, size: 0.05, map: dot, transparent: true, alphaTest: 0.1, depthWrite: false }),
  ] as const;
  const brain = new Group();
  brain.rotation.x = 0.12; // a little tilt so the top shows
  brain.add(new LineSegments(geometries[0], materials[0]));
  brain.add(new Points(geometries[1], materials[1]));
  brain.add(new Points(geometries[2], materials[2]));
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
      materials.forEach((m) => m.dispose());
      dot.dispose();
      renderer.dispose();
    },
  };
}
