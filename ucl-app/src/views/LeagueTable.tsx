import { useState } from "react";
import { Chip, ResultBadge, Section, TeamName } from "@/components/ui";
import { asNumber, asText, type Row } from "@/lib/rows";
import { useRows } from "@/lib/use-rows";
import { isZoneBoundary, ZONES, zoneOf, type ZoneKey } from "@/lib/zones";
import { leagueTableQuery, teamMatchStatsQuery } from "@/queries";

// League phase table with qualification zones, form and the race for the top 8 / top 24.
// Clicking a team opens its profile.
export function LeagueTable({ onSelectTeam }: { onSelectTeam: (teamId: string) => void }) {
    const [zoneFilter, setZoneFilter] = useState<ZoneKey | "all">("all");
    const { rows, isLoading, error } = useRows(leagueTableQuery);
    const teamMatches = useRows(teamMatchStatsQuery);

    const sorted = [...rows].sort((a, b) => asNumber(a.position) - asNumber(b.position));
    const visible = zoneFilter === "all" ? sorted : sorted.filter((row) => zoneOf(asNumber(row.position)).key === zoneFilter);
    const form = lastResults(teamMatches.rows, 5);

    return (
        <div className="grid gap-6 xl:grid-cols-3">
            <Section
                title="League phase table"
                subtitle="36 teams, 8 matchdays. Click a team to see its profile."
                isLoading={isLoading}
                error={error}
                className="xl:col-span-2"
                actions={
                    <div className="flex flex-wrap gap-1">
                        <Chip active={zoneFilter === "all"} onClick={() => setZoneFilter("all")}>All</Chip>
                        {ZONES.map((zone) => (
                            <Chip key={zone.key} active={zoneFilter === zone.key} onClick={() => setZoneFilter(zone.key)}>{zone.label}</Chip>
                        ))}
                    </div>
                }
            >
                <div className="overflow-x-auto">
                    <table className="w-full text-300">
                        <thead>
                            <tr className="border-b border-border text-left text-muted-foreground">
                                <th className="p-2">#</th>
                                <th className="p-2">Team</th>
                                <th className="p-2 text-right">P</th>
                                <th className="p-2 text-right">W</th>
                                <th className="p-2 text-right">D</th>
                                <th className="p-2 text-right">L</th>
                                <th className="p-2 text-right">GF</th>
                                <th className="p-2 text-right">GA</th>
                                <th className="p-2 text-right">GD</th>
                                <th className="p-2 text-right">Pts</th>
                                <th className="hidden p-2 md:table-cell">Form</th>
                                <th className="hidden p-2 lg:table-cell">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visible.map((row) => {
                                const position = asNumber(row.position);
                                const zone = zoneOf(position);
                                const teamId = asText(row.team_id);
                                // A stronger line under places 8, 16 and 24 shows where the zones end.
                                const boundary = zoneFilter === "all" && isZoneBoundary(position);
                                return (
                                    <tr
                                        key={teamId}
                                        className="border-b border-border hover:bg-hover"
                                        style={boundary ? { borderBottom: `2px solid ${zone.color}` } : undefined}
                                    >
                                        <td className="p-2 font-semibold" style={{ boxShadow: `inset 4px 0 0 ${zone.color}` }}>
                                            <span className="pl-1">{position}</span>
                                        </td>
                                        <td className="p-2">
                                            <TeamName name={asText(row.team)} logo={asText(row.logo)} onClick={() => onSelectTeam(teamId)} />
                                        </td>
                                        <td className="p-2 text-right">{asText(row.played)}</td>
                                        <td className="p-2 text-right">{asText(row.wins)}</td>
                                        <td className="p-2 text-right">{asText(row.draws)}</td>
                                        <td className="p-2 text-right">{asText(row.losses)}</td>
                                        <td className="p-2 text-right">{asText(row.goals_for)}</td>
                                        <td className="p-2 text-right">{asText(row.goals_against)}</td>
                                        <td className="p-2 text-right">{signed(asNumber(row.goal_difference))}</td>
                                        <td className="p-2 text-right font-semibold">{asText(row.points)}</td>
                                        <td className="hidden p-2 md:table-cell">
                                            <div className="flex gap-0.5">{(form.get(teamId) ?? []).map((result, i) => <ResultBadge key={i} result={result} />)}</div>
                                        </td>
                                        <td className="hidden p-2 lg:table-cell">
                                            <span className="inline-flex items-center gap-1.5 text-200">
                                                <span className="h-2 w-2 rounded-full" style={{ background: zone.color }} />
                                                {zone.label}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </Section>

            <div className="flex flex-col gap-6">
                <Section title="Qualification zones" isLoading={isLoading} error={error} className="">
                    <ul className="space-y-3 text-300">
                        {ZONES.map((zone) => {
                            const teams = sorted.filter((row) => zoneOf(asNumber(row.position)).key === zone.key);
                            const points = teams.map((row) => asNumber(row.points));
                            return (
                                <li key={zone.key} className="rounded-lg border border-border p-3" style={{ borderLeft: `4px solid ${zone.color}` }}>
                                    <div className="flex justify-between font-semibold">
                                        <span>{zone.label}</span>
                                        <span className="text-muted-foreground">{zone.from}-{zone.to}</span>
                                    </div>
                                    <div className="text-200 text-muted-foreground">{zone.description}</div>
                                    {points.length > 0 && (
                                        <div className="mt-1 text-200">
                                            {teams.length} teams · {Math.min(...points)}-{Math.max(...points)} pts
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </Section>

                <Section title="Race for qualification" subtitle="Points gap at the zone cut-off lines" isLoading={isLoading} error={error} className="">
                    <div className="space-y-3">
                        <CutOff sorted={sorted} above={8} label="Top 8 (Round of 16)" />
                        <CutOff sorted={sorted} above={16} label="Top 16 (seeded play-off)" />
                        <CutOff sorted={sorted} above={24} label="Top 24 (play-off)" />
                    </div>
                </Section>
            </div>
        </div>
    );
}

// The team just inside and the team just outside a cut-off line, and the points gap between them.
function CutOff({ sorted, above, label }: { sorted: Row[]; above: number; label: string }) {
    const inside = sorted.find((row) => asNumber(row.position) === above);
    const outside = sorted.find((row) => asNumber(row.position) === above + 1);
    if (!inside || !outside) return null;
    const gap = asNumber(inside.points) - asNumber(outside.points);
    return (
        <div className="rounded-lg border border-border p-3 text-300">
            <div className="mb-1 flex justify-between">
                <span className="font-semibold">{label}</span>
                <span className={gap === 0 ? "font-semibold text-destructive" : "text-muted-foreground"}>
                    {gap === 0 ? "level on points" : `${gap} pt${gap === 1 ? "" : "s"} gap`}
                </span>
            </div>
            <div className="flex justify-between text-200 text-muted-foreground">
                <span>{above}. {asText(inside.team)} ({asText(inside.points)})</span>
                <span>{above + 1}. {asText(outside.team)} ({asText(outside.points)})</span>
            </div>
        </div>
    );
}

// Last n results (W / D / L) of every team, oldest first, so the newest is on the right.
function lastResults(rows: Row[], n: number): Map<string, string[]> {
    const byTeam = new Map<string, Row[]>();
    for (const row of rows) {
        const teamId = asText(row.team_id);
        byTeam.set(teamId, [...(byTeam.get(teamId) ?? []), row]);
    }
    const form = new Map<string, string[]>();
    for (const [teamId, matches] of byTeam) {
        const recent = [...matches].sort((a, b) => asNumber(a.matchday) - asNumber(b.matchday)).slice(-n);
        form.set(teamId, recent.map((row) => asText(row.result)));
    }
    return form;
}

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));
