/**
 * Downloads the public-domain ENABLE word list and writes one file per
 * first letter to public/words/<letter>.txt (lower-case, one word per line).
 *
 * It also downloads AGID (Kevin Atkinson's Automatically Generated Inflection Database)
 * and writes public/words/<letter>.forms.txt: one "inflected base" pair per line
 * (poops poop, pooped poop), so Word Burst counts all forms of a word once.
 * Run with: npm run words   (needs the `tar` command)
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const SOURCE = "https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt";
const AGID_SOURCE = "https://downloads.sourceforge.net/project/wordlist/AGID/2016.01.19/agid-2016.01.19.tar.gz";
const OUT_DIR = path.join(process.cwd(), "public", "words");

/** Downloads and unpacks AGID; returns the text of infl.txt and the README (for the licence). */
async function downloadAgid(): Promise<{ infl: string; readme: string }> {
  const res = await fetch(AGID_SOURCE);
  if (!res.ok) throw new Error(`AGID download failed: ${res.status} ${res.statusText}`);
  const dir = await mkdtemp(path.join(tmpdir(), "agid-"));
  const archive = path.join(dir, "agid.tar.gz");
  await writeFile(archive, Buffer.from(await res.arrayBuffer()));
  execFileSync("tar", ["-xzf", archive, "-C", dir]);
  const root = path.join(dir, "agid-2016.01.19");
  return { infl: await readFile(path.join(root, "infl.txt"), "latin1"), readme: await readFile(path.join(root, "README"), "latin1") };
}

/**
 * Inflected form -> base form. Only sure entries are kept: no "?" part of speech, no ~ ! ? tags,
 * no variant level 2 or higher. A form is mapped only when it starts with the same letter as its
 * base, the base is in the word list, and the form is not itself a sure base word in AGID
 * (so "left" stays "left", and "went" is not merged into "go").
 */
export function buildForms(infl: string, words: Set<string>): Map<string, string> {
  const bases = new Set<string>();
  const pairs: [string, string][] = [];
  for (const line of infl.split(/\r?\n/)) {
    const m = /^([A-Za-z']+) ([VNA])(\??): (.*)$/.exec(line);
    if (!m) continue;
    const base = m[1].toLowerCase();
    if (m[3] === "?") continue; // part of speech not sure: neither a base word nor a source of forms
    bases.add(base);
    for (const entry of m[4].split(/ \| |, /)) {
      const e = /^([A-Za-z']+)([~<!?]*)(?: (\d))?(?: \{.*\})?$/.exec(entry.trim());
      if (!e) continue;
      const [, form, tags, variant] = e;
      if (/[~!?]/.test(tags) || (variant && Number(variant) >= 2)) continue;
      pairs.push([form.toLowerCase(), base]);
    }
  }
  const forms = new Map<string, string>();
  for (const [form, base] of pairs) {
    if (form === base || forms.has(form) || bases.has(form)) continue;
    if (form[0] !== base[0] || !words.has(base) || !words.has(form)) continue;
    forms.set(form, base);
  }
  return forms;
}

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

  const agid = await downloadAgid();
  const forms = buildForms(agid.infl, new Set(words));
  const formsByLetter = new Map<string, string[]>();
  for (const [form, base] of forms) {
    if (!formsByLetter.has(form[0])) formsByLetter.set(form[0], []);
    formsByLetter.get(form[0])!.push(`${form} ${base}`);
  }
  for (const [letter, list] of [...formsByLetter].sort()) {
    await writeFile(path.join(OUT_DIR, `${letter}.forms.txt`), list.sort().join("\n") + "\n");
  }
  // The AGID README holds its copyright and permission notices (and the WordNet notice it relies on).
  await writeFile(path.join(OUT_DIR, "AGID-LICENSE.txt"),
    `Word forms (*.forms.txt) are built from AGID by Kevin Atkinson: ${AGID_SOURCE}\nIts full README, with all copyright and permission notices, follows.\n\n${agid.readme}`);
  console.log(`Wrote ${forms.size} word forms to ${OUT_DIR}/<letter>.forms.txt`);
}

if (process.argv[1]?.endsWith("build-word-lists.ts")) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
