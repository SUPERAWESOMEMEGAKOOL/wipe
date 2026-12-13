/**
 * Imports the MaRs-IB items used by the Pattern drill.
 * Source: Chierchia et al. (2019), https://osf.io/g96f4/ — licence CC BY-NC 3.0 (non-commercial).
 * Uses item set 1 (the set tested in the paper), test form 1, "minimal difference" distractors.
 * Writes public/marsib/<item>/{M,T1,T2,T3,T4}.jpeg (T1 = correct answer),
 * public/marsib/LICENSE.txt and src/lib/drills/pattern/marsib.json.
 * Run with: npm run marsib   (needs the `unzip` command)
 */
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const TEST_FORM_1 = "https://osf.io/download/nd7qs/";
const DIMENSIONALITY = "https://osf.io/download/29awv/";
const STATS_BY_FORM = "https://osf.io/download/ur6h9/";
const LICENSE = "https://osf.io/download/rd5jv/"; // fallback below if this id changes

const root = process.cwd();
const outDir = path.join(root, "public", "marsib");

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
    for (const part of ["M", "T1", "T2", "T3", "T4"]) await copyFile(path.join(tmp, "tf1", pick(part)), path.join(dir, `${part}.jpeg`));
    const s = stats.find((r) => Number(r.Item) === item);
    items.push({
      item,
      dimensionality: Number(d["Dimensionality Score"]),
      percentCorrect: s && s["Mean.correct"] !== "NA" ? Number(s["Mean.correct"]) : null,
      n: s ? Number(s.N) : 0,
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
      "Item set 1, test form 1, minimal-difference distractors. Files renamed to <item>/{M,T1..T4}.jpeg; T1 is the correct answer.",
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
