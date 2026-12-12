"use client";

import { useState, type ReactNode } from "react";
import { DRILLS } from "@/lib/drills/registry";
import type { DrillId, DrillMode } from "@/lib/drills/types";
import { Button } from "@/components/ui";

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
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">{DRILLS[drillId].name}</h2>
      <p className="text-sm text-gray-600">
        {MODE_LABEL[mode]}{mode === "training" && level ? ` · level ${level}` : ""}
      </p>
      <p>{instructions}</p>
      <Button autoFocus onClick={() => setStarted(true)}>Start</Button>
    </div>
  );
}
