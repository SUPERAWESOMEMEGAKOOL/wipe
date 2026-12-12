import type { ComponentType } from "react";
import type { DrillId, DrillProps } from "@/lib/drills/types";
import { SnapDrill } from "./SnapDrill";
import { SprintDrill } from "./SprintDrill";

export const DRILL_COMPONENTS: Partial<Record<DrillId, ComponentType<DrillProps>>> = {
  snap: SnapDrill,
  sprint: SprintDrill,
};
