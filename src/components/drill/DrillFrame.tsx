"use client";

import { useState, type ReactNode } from "react";
import { DRILLS } from "@/lib/drills/registry";
import type { DrillId, DrillMode } from "@/lib/drills/types";
import { Button, Label } from "@/components/ui";

const MODE_LABEL: Record<DrillMode, string> = {
  practice: "Practice — this does not count",
  baseline: "Test",
  training: "Training",
  standard: "Standard test",
};

/** One screen, one task: title and instructions, then the task after "Start". */
export function DrillFrame({ drillId, mode, level, instructions, children }: {
  drillId: DrillId;
  mode: DrillMode;
  level?: number;
  instructions: string;
  children: ReactNode;
}) {
  const [started, setStarted] = useState(false);
  if (started) return <div className="flex flex-col gap-4">{children}</div>;
  return (
    <div className="flex flex-col gap-4 rounded-md border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-1">
        <Label>{MODE_LABEL[mode]}{mode === "training" && level ? ` · level ${level}` : ""}</Label>
        <h2 className="text-2xl font-semibold tracking-tight">{DRILLS[drillId].name}</h2>
      </div>
      <p className="leading-relaxed text-gray-700">{instructions}</p>
      <Button autoFocus onClick={() => setStarted(true)}>Start</Button>
    </div>
  );
}
