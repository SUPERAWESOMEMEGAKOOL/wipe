/** The memory guide: three tips on the Chain test's 3×3 grid, and a memory palace. */

/** Tiles 0–8, left to right and top to bottom (shown as 1–9, like a phone keypad). */
export type Tile = number;

export type GridHelper = "shape" | "chunks" | "numbers";

export interface GridTip {
  title: string;
  line: string;
  /** What helps while the sequence plays: the shape drawn after it, groups of three, or numbers. */
  helper: GridHelper;
  rounds: Tile[][];
}

export const GRID_TIPS: GridTip[] = [
  {
    title: "See the shape",
    line: "Don't remember a list of tiles. Remember the shape they draw.",
    helper: "shape",
    rounds: [[0, 1, 2, 5], [6, 4, 2, 5, 8], [0, 3, 6, 7, 8, 5]],
  },
  {
    title: "Chunk it",
    line: "Long sequences are easier in groups of three. Hold each group as one piece.",
    helper: "chunks",
    rounds: [[0, 1, 4, 8, 7, 6], [6, 3, 0, 1, 2, 5, 8, 7, 4]],
  },
  {
    title: "Give the tiles numbers",
    line: "Number the tiles 1 to 9 like a phone keypad, and say the sequence to yourself as it plays.",
    helper: "numbers",
    rounds: [[0, 4, 8, 5, 1], [2, 4, 6, 7, 3, 1], [8, 5, 2, 1, 0, 3, 6]],
  },
];

export const PALACE = {
  title: "Build a memory palace",
  line: "Walk through a place you know and leave one thing in each room. To remember, walk the route again.",
  rooms: ["Front door", "Hall", "Kitchen", "Living room", "Bedroom"],
  items: [
    { id: "apple", story: "A giant apple is blocking the front door." },
    { id: "key", story: "A key dangles from the hall light." },
    { id: "umbrella", story: "An umbrella is open in the kitchen sink." },
    { id: "book", story: "A red book lies open on the sofa." },
    { id: "candle", story: "A candle is burning on the bed." },
  ],
  /** The order the choices are shown in when walking the route again (not the room order). */
  choiceOrder: [3, 0, 4, 1, 2],
} as const;

export type PalaceItem = (typeof PALACE.items)[number]["id"];

/** Groups of three, the last one possibly shorter. */
export function chunks(seq: readonly Tile[], size = 3): Tile[][] {
  const out: Tile[][] = [];
  for (let k = 0; k < seq.length; k += size) out.push(seq.slice(k, k + size));
  return out;
}

/** Keys 1–9 as tiles, laid out like a phone keypad; null for any other key. */
export function keypadTile(key: string): Tile | null {
  return /^[1-9]$/.test(key) ? Number(key) - 1 : null;
}

/** A tap while repeating `seq`, with `progress` tiles already right. */
export function tap(seq: readonly Tile[], progress: number, tile: Tile): "next" | "miss" | "done" {
  if (seq[progress] !== tile) return "miss";
  return progress + 1 === seq.length ? "done" : "next";
}
