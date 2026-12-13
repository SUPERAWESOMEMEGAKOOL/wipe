import { DRILLS } from "@/lib/drills/registry";
import type { Stats } from "@/lib/engine/stats";
import { formatChange, formatScore } from "@/components/drill/format";
import { tableClass } from "@/components/ui";

/** The headline and the "You vs Day One" table, shared by the Stats page and the weekly look back. */
export function StatsSummary({ stats }: { stats: Stats }) {
  const rows = stats.drills.filter((d) => d.dayOne && d.now !== null && d.change);
  const biggest = rows
    .filter((d) => d.change!.kind === "percent" && d.change!.value > 0)
    .sort((a, b) => b.change!.value - a.change!.value)[0];
  return (
    <div className="flex flex-col gap-3">
      <p>
        {stats.retested === 0
          ? "Take a standard test (or a checkpoint) to compare a skill with Day One."
          : stats.improved === 0
            ? `No skill is above Day One yet on the ${stats.retested === 1 ? "skill" : `${stats.retested} skills`} you have retested. That is normal early on.`
            : `Better than Day One on ${stats.improved} of the ${stats.retested} ${stats.retested === 1 ? "skill" : "skills"} you have retested.`}
        {biggest && ` Biggest gain: ${DRILLS[biggest.drillId].name}, ${formatChange(biggest.change!)}.`}
      </p>
      <p className="text-sm text-gray-500">
        Today: {stats.today.length} {stats.today.length === 1 ? "round" : "rounds"} · This week: {stats.roundsThisWeek} {stats.roundsThisWeek === 1 ? "round" : "rounds"}
      </p>
      {rows.length > 0 && (
        <table className={tableClass}>
          <thead><tr><th>Skill</th><th>Day One</th><th>Now</th><th>Change</th></tr></thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.drillId}>
                <td>{DRILLS[d.drillId].name}</td>
                <td>{formatScore(d.drillId, d.dayOne!.score)}</td>
                <td>{formatScore(d.drillId, d.now!)}</td>
                <td className={d.change!.value > 0 ? "font-semibold" : ""}>{formatChange(d.change!)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="text-xs text-gray-500">
        &ldquo;Now&rdquo; is the middle of your last 5 standard tests. These numbers are about Wipe&apos;s tests. Scores often rise
        early on just from knowing the tasks better.
      </p>
    </div>
  );
}
