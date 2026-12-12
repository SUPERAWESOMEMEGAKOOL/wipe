/**
 * Downloads the public-domain ENABLE word list and writes one file per
 * first letter to public/words/<letter>.txt (lower-case, one word per line).
 * Run with: npm run words
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const SOURCE = "https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt";
const OUT_DIR = path.join(process.cwd(), "public", "words");

async function main() {
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`Download failed: ${res.status} ${res.statusText}`);
  const words = (await res.text())
    .split(/\r?\n/)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => /^[a-z]+$/.test(w));

  const byLetter = new Map<string, string[]>();
  for (const w of words) {
    if (!byLetter.has(w[0])) byLetter.set(w[0], []);
    byLetter.get(w[0])!.push(w);
  }

  await mkdir(OUT_DIR, { recursive: true });
  for (const [letter, list] of [...byLetter].sort()) {
    await writeFile(path.join(OUT_DIR, `${letter}.txt`), list.join("\n") + "\n");
  }
  console.log(`Wrote ${words.length} words in ${byLetter.size} files to ${OUT_DIR}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
