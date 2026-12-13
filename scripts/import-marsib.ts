/**
 * Imports the MaRs-IB items used by the Pattern drill.
 * Source: Chierchia et al. (2019), https://osf.io/g96f4/ — licence CC BY-NC 3.0 (non-commercial).
 * Uses item set 1 (the set tested in the paper), test form 1, "minimal difference" distractors.
 * Writes public/marsib/<item>/M.jpeg plus the 4 options under opaque names (so the page does not
 * show which option is correct; marsib.json lists them in T1–T4 order, T1 = correct answer),
 * public/marsib/LICENSE.txt and src/lib/drills/pattern/marsib.json.
 * Run with: npm run marsib   (needs the `unzip` command)
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const TEST_FORM_1 = "https://osf.io/download/nd7qs/";
const DIMENSIONALITY = "https://osf.io/download/29awv/";
const STATS_BY_FORM = "https://osf.io/download/ur6h9/";
const LICENSE = "https://osf.io/download/rd5jv/"; // fallback below if this id changes

const root = process.cwd();
const outDir = path.join(root, "public", "marsib");

/** Opaque, stable file name for option T<n> of an item. */
function optionId(item: number, n: number): string {
  return createHash("sha256").update(`marsib:${item}:T${n}`).digest("hex").slice(0, 12);
}

async function download(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

/** The CSV files use \r line endings. */
function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n?/g, "\n").trim().split("\n");
  const head = lines[0].split(",").map((h) => h.replace(/"/g, ""));
  return lines.slice(1).map((l) => Object.fromEntries(l.split(",").map((v, i) => [head[i], v.replace(/"/g, "")])));
}

async function main() {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "marsib-"));
  const zip = path.join(tmp, "tf1.zip");
  await writeFile(zip, await download(TEST_FORM_1));
  execFileSync("unzip", ["-q", "-o", zip, "-d", tmp]);
  const files = (await readdir(path.join(tmp, "tf1"))).filter((f) => f.endsWith(".jpeg"));

  const dims = parseCsv((await download(DIMENSIONALITY)).toString("utf8"));
  const stats = parseCsv((await download(STATS_BY_FORM)).toString("utf8")).filter((r) => r.Group === "total");

  const items = [];
  for (const d of dims) {
    const item = Number(d.Item);
    const pick = (part: string) => {
      const name = files.find((f) => f.startsWith(`tf1_${item}_${part}_`) && (part === "M" || f.endsWith("_md.jpeg")));
      if (!name) throw new Error(`Missing image ${part} for item ${item}`);
      return name;
    };
    const dir = path.join(outDir, String(item));
    await mkdir(dir, { recursive: true });
    await copyFile(path.join(tmp, "tf1", pick("M")), path.join(dir, "M.jpeg"));
    const options = [1, 2, 3, 4].map((n) => optionId(item, n));
    for (const [i, id] of options.entries()) await copyFile(path.join(tmp, "tf1", pick(`T${i + 1}`)), path.join(dir, `${id}.jpeg`));
    const s = stats.find((r) => Number(r.Item) === item);
    items.push({
      item,
      dimensionality: Number(d["Dimensionality Score"]),
      percentCorrect: s && s["Mean.correct"] !== "NA" ? Number(s["Mean.correct"]) : null,
      n: s ? Number(s.N) : 0,
      options,
    });
  }

  let licence: string;
  try {
    licence = (await download(LICENSE)).toString("utf8");
  } catch {
    licence = "Creative Commons Attribution-NonCommercial 3.0 Unported — https://creativecommons.org/licenses/by-nc/3.0/legalcode\n";
  }
  await writeFile(
    path.join(outDir, "LICENSE.txt"),
    [
      "Matrix Reasoning Item Bank (MaRs-IB) — images in this folder.",
      "Chierchia, G., Fuhrmann, D., Knoll, L. J., Pi-Sunyer, B. P., Sakhardande, A. L., & Blakemore, S. J. (2019).",
      "The matrix reasoning item bank (MaRs-IB): novel, open-access abstract reasoning items for adolescents and adults.",
      "Royal Society Open Science, 6(10), 190232. https://doi.org/10.1098/rsos.190232 — source: https://osf.io/g96f4/",
      "Item set 1, test form 1, minimal-difference distractors. Files renamed: <item>/M.jpeg is the matrix; the four options have opaque names.",
      "Use is limited to non-commercial purposes. MaRs-IB is not an IQ test.",
      "",
      licence,
    ].join("\n"),
  );
  await writeFile(path.join(root, "src/lib/drills/pattern/marsib.json"), JSON.stringify(items, null, 1) + "\n");
  console.log(`Imported ${items.length} MaRs-IB items into ${outDir}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
