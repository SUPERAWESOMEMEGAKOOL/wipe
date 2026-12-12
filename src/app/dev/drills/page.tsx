"use client";

// Temporary page for trying drills during development. Removed before release.
import { useState } from "react";
import { DRILL_ORDER, DRILLS } from "@/lib/drills/registry";
import type { DrillId, DrillMode, DrillResult } from "@/lib/drills/types";
import { DRILL_COMPONENTS } from "@/components/drills";
import { ResultsScreen } from "@/components/drill/ResultsScreen";
import { Button, Page } from "@/components/ui";

export default function DevDrillsPage() {
  const [drillId, setDrillId] = useState<DrillId>("snap");
  const [mode, setMode] = useState<DrillMode>("practice");
  const [level, setLevel] = useState(1);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<DrillResult | null>(null);
  const Drill = DRILL_COMPONENTS[drillId];

  return (
    <Page title="Drill test bench">
      <div className="flex flex-wrap gap-2">
        <select value={drillId} onChange={(e) => { setDrillId(e.target.value as DrillId); setResult(null); setRun(run + 1); }}>
          {DRILL_ORDER.map((d) => <option key={d} value={d}>{DRILLS[d].name}</option>)}
        </select>
        <select value={mode} onChange={(e) => { setMode(e.target.value as DrillMode); setResult(null); setRun(run + 1); }}>
          {(["practice", "baseline", "training", "standard"] as const).map((m) => <option key={m}>{m}</option>)}
        </select>
        <input type="number" min={1} value={level} onChange={(e) => setLevel(Number(e.target.value))} className="w-16 border" />
        <Button variant="secondary" onClick={() => { setResult(null); setRun(run + 1); }}>Restart</Button>
      </div>
      {result ? (
        <>
          <ResultsScreen result={result} summary={null} history={[]} onAgain={() => { setResult(null); setRun(run + 1); }} />
          <pre className="overflow-auto bg-gray-100 p-2 text-xs">{JSON.stringify(result, null, 2)}</pre>
        </>
      ) : Drill ? (
        <Drill key={run} mode={mode} level={level} onFinish={(r) => { console.log(r); setResult(r); }} />
      ) : (
        <p>Not built yet.</p>
      )}
    </Page>
  );
}
