// UNUSED since v1.1 (Pattern now uses MaRs-IB pictures). Kept until the owner agrees to delete it.
type Tile = { shape: "circle" | "square" | "triangle" | "diamond"; colour: "red" | "blue" | "green" | "yellow"; size: "small" | "medium" | "large"; count: number };

const FILL: Record<Tile["colour"], string> = { red: "#d62728", blue: "#1f77b4", green: "#2ca02c", yellow: "#e8b100" };
const SCALE: Record<Tile["size"], number> = { small: 0.45, medium: 0.7, large: 0.95 };

function Shape({ shape, colour, s }: { shape: Tile["shape"]; colour: Tile["colour"]; s: number }) {
  const r = 9 * s;
  const props = { fill: FILL[colour], stroke: "#111", strokeWidth: 0.6 };
  switch (shape) {
    case "circle": return <circle cx={10} cy={10} r={r} {...props} />;
    case "square": return <rect x={10 - r} y={10 - r} width={2 * r} height={2 * r} {...props} />;
    case "triangle": return <polygon points={`10,${10 - r} ${10 + r},${10 + r} ${10 - r},${10 + r}`} {...props} />;
    case "diamond": return <polygon points={`10,${10 - r} ${10 + r},10 10,${10 + r} ${10 - r},10`} {...props} />;
  }
}

export const describeTile = (t: Tile) => `${t.count} ${t.size} ${t.colour} ${t.shape}${t.count > 1 ? "s" : ""}`;

/** A tile: 1–3 shapes. Colour is also shown as a letter, so it is never the only cue. */
export function PatternTile({ tile }: { tile: Tile | null }) {
  if (!tile) return <div className="flex aspect-square items-center justify-center rounded border-2 border-dashed border-gray-400 text-3xl">?</div>;
  return (
    <div className="relative flex aspect-square items-center justify-center gap-1 rounded border border-gray-300 bg-white p-1" aria-label={describeTile(tile)} role="img">
      {Array.from({ length: tile.count }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className="w-1/3"><Shape shape={tile.shape} colour={tile.colour} s={SCALE[tile.size]} /></svg>
      ))}
      <span className="absolute bottom-0.5 right-1 text-[10px] text-gray-500" aria-hidden>{tile.colour[0].toUpperCase()}</span>
    </div>
  );
}
