import { notFound } from "next/navigation";
import { DRILL_ORDER } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";
import { FreePlay } from "./FreePlay";

export function generateStaticParams() {
  return DRILL_ORDER.map((id) => ({ id }));
}

export default async function DrillPage({ params }: PageProps<"/drills/[id]">) {
  const { id } = await params;
  if (!DRILL_ORDER.includes(id as DrillId)) notFound();
  return <FreePlay drillId={id as DrillId} />;
}
