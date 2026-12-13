/**
 * K2 from the south (Concordia), as a few grey lines in the manner of a chocolate-box mountain sketch.
 * Traced from the photo "K2 2006b.jpg" by Svy123 (Wikimedia Commons, CC BY 3.0,
 * https://commons.wikimedia.org/wiki/File:K2_2006b.jpg): the skyline from the photo's pixels, the ridges
 * by hand. Coordinates are the photo's pixels (1600 × 1200). Decoration only.
 */

/** Each line as "x,y x,y …", in the photo's pixels. */
const LINES = {
  // skyline: left peaks, K2's south-west ridge, summit, the Abruzzi ridge and its Shoulder
  sky: "0,458 68,537 80,560 92,572 124,572 144,552 148,554 152,570 156,571 168,572 180,566 196,575 216,573 232,581 280,575 288,565 316,548 360,510 380,476 424,437 472,385 496,379 532,356 560,312 568,309 592,272 616,256 632,232 640,227 664,226 688,204 708,195 744,160 752,147 792,121 808,103 824,100 836,89 844,87 884,90 944,147 980,166 992,176 996,206 1000,212 1024,240 1048,256 1168,309 1196,311 1200,319 1208,321 1224,338 1232,340 1240,352 1264,363 1272,371 1288,376 1312,404 1356,440 1384,471",
  // the rock wall on the right
  farRight: "1384,471 1392,464 1400,445 1408,459 1412,459 1440,423 1464,404 1516,335 1540,314 1576,257 1596,236",
  // the central rock spur of the south face
  rib1: "845,92 838,130 815,180 790,240 770,300 760,360 745,430 725,500 705,580 690,660 680,740",
  // the snow couloir's edge
  rib2: "884,92 900,140 908,200 915,270 925,340 945,410 975,480 1005,540 1030,600",
  // below the Shoulder
  rib3: "996,206 1010,260 1030,320 1060,380 1090,430 1120,480",
  // the left face
  rib4: "640,227 600,330 560,420 520,480",
  // the rock band on the right face
  rib5: "1196,311 1185,360 1165,415 1145,470 1132,520",
  // the near rock ridge in front
  front: "680,1200 720,1080 800,1000 840,960 900,880 960,820 1000,780 1050,700 1100,650 1150,600 1200,520 1255,465 1290,480 1330,500 1370,490",
  // a ridge on the left
  left2: "400,620 450,700 500,780 540,850 560,900",
  // the glacier's edge
  glacier: "0,1072 120,1080 260,1090 400,1094 560,1082 700,1072",
} as const;

/** The mountains against the sky, closed along the bottom (filled a shade lighter than the page, like snow). */
const MASS = `${LINES.sky} ${LINES.farRight} 1600,1200 0,1200`;
/** The near rock ridge on the right, a shade darker than the page. */
const NEAR = `${LINES.front} ${LINES.farRight.split(" ").filter((p) => Number(p.split(",")[0]) > 1370).join(" ")} 1600,1200`;

/** The part of the photo that is drawn (x, y, width, height): the mountain and a little around it. */
const VIEW = [150, 60, 1300, 1100] as const;

/**
 * Sized by the height of the space it is in and centred, so it stands behind the brain on wide and
 * narrow screens alike (narrow screens crop the sides). The edges fade into the page.
 */
/** Fades the sides and the bottom into the page (the two gradients are intersected). */
const FADE = "linear-gradient(to right, transparent, black 32%, black 68%, transparent), linear-gradient(to bottom, black 50%, transparent 95%)";

export function K2({ className = "" }: { className?: string }) {
  const [, , w, h] = VIEW;
  return (
    <svg
      aria-hidden
      viewBox={VIEW.join(" ")}
      style={{ aspectRatio: `${w} / ${h}`, maskImage: FADE, WebkitMaskImage: FADE, maskComposite: "intersect", WebkitMaskComposite: "source-in" }}
      className={`pointer-events-none max-w-none select-none ${className}`}
    >
      <g>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polygon points={MASS} fill="#f6f6f5" fillOpacity="0.8" />
          <polygon points={NEAR} fill="#dededc" fillOpacity="0.7" />
          <g stroke="#adadad" strokeWidth="1">
            {(["rib1", "rib2", "rib3", "rib4", "rib5", "left2", "glacier"] as const).map((k) => (
              <polyline key={k} points={LINES[k]} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
          <g stroke="#8c8c8c" strokeWidth="1.4">
            {(["sky", "farRight", "front"] as const).map((k) => (
              <polyline key={k} points={LINES[k]} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
}
