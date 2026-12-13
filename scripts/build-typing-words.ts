/**
 * Downloads the New General Service List (NGSL) 1.2 with its frequency ranks and writes
 * public/words/typing.txt: its 2,809 words, most common first, one per line. The typing drill
 * takes its words from the top N (e.g. the top 200 for the standard test, like Monkeytype's "English 200").
 *
 * NGSL by Browne, C., Culligan, B., and Phillips, J. (https://www.newgeneralservicelist.com),
 * licensed CC BY-SA 4.0. The word file is shared under the same licence (see typing.LICENSE.txt).
 * Run with: npm run typing-words
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const SOURCE = "https://www.newgeneralservicelist.com/s/NGSL_12_stats.csv";
const OUT_DIR = path.join(process.cwd(), "public", "words");

const LICENSE = `typing.txt: the 2,809 words of the New General Service List (NGSL) 1.2, most common first
(by the list's own frequency rank, "SFI Rank"). Only the words and their order are kept.

Source: New General Service List by Browne, C., Culligan, B., and Phillips, J.
https://www.newgeneralservicelist.com (downloaded from ${SOURCE})
Licence: Creative Commons Attribution-ShareAlike 4.0 International
https://creativecommons.org/licenses/by-sa/4.0/
Changes: kept only the word and its rank; lower-cased; one word per line.
This file (typing.txt) is shared under the same licence.
`;

async function main() {
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`NGSL download failed: ${res.status} ${res.statusText}`);
  const lines = (await res.text()).trim().split(/\r?\n/);
  const header = lines[0].split(",");
  const wordCol = header.indexOf("Lemma"), rankCol = header.indexOf("SFI Rank");
  if (wordCol < 0 || rankCol < 0) throw new Error(`Unexpected NGSL columns: ${lines[0]}`);
  const rows = lines.slice(1).map((l) => l.split(",")).map((c) => ({ word: c[wordCol].trim().toLowerCase(), rank: Number(c[rankCol]) }));
  const words = rows.filter((r) => /^[a-z]+$/.test(r.word) && Number.isFinite(r.rank)).sort((a, b) => a.rank - b.rank).map((r) => r.word);
  const unique = [...new Set(words)];
  if (unique.length < 2500) throw new Error(`Only ${unique.length} words: the source has changed`);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(path.join(OUT_DIR, "typing.txt"), unique.join("\n") + "\n");
  await writeFile(path.join(OUT_DIR, "typing.LICENSE.txt"), LICENSE);
  console.log(`Wrote ${unique.length} words to public/words/typing.txt`);
}

main().catch((e) => { console.error(e); process.exit(1); });
