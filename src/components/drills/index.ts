import type { ComponentType } from "react";
import type { DrillId, DrillProps } from "@/lib/drills/types";
import { ChainDrill } from "./ChainDrill";
import { SnapDrill } from "./SnapDrill";
import { SprintDrill } from "./SprintDrill";
import { TypingDrill } from "./TypingDrill";
import { WordBurstDrill } from "./WordBurstDrill";

export const DRILL_COMPONENTS: Record<DrillId, ComponentType<DrillProps>> = {
  chain: ChainDrill,
  "word-burst": WordBurstDrill,
  snap: SnapDrill,
  sprint: SprintDrill,
  typing: TypingDrill,
};
