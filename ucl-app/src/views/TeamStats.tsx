import { useState } from "react";
import { ScatterChart } from "@/components/ScatterChart";
import { BarList, Chip, Filter, FilterBar, Kpi, KpiRow, Section, Select, TeamName } from "@/components/ui";
import { asNumber, asText, type Row } from "@/lib/rows";
import { filterMatches, metric, METRICS, PRESETS, sumTotals, totalsByTeam, type MatchFilter, type MetricKey, type TeamTotals } from "@/lib/team-metrics";
import { useRows } from "@/lib/use-rows";
import { LEAGUE_PHASE_MATCHDAYS, ZONES, zoneOf, type ZoneKey } from "@/lib/zones";
import { leagueTableQuery, teamMatchStatsQuery } from "@/queries";

interface TeamInfo {
    name: string;
    logo: string;
    zone: ZoneKey;
    zoneColor: string;
}

// Team analysis: every number is calculated in the browser from one row per team per match,
// so the filters (venue, matchdays, zone) work instantly without new queries.
export function TeamStats({ onSelectTeam }: { onSelectTeam: (teamId: string) => void }) {
    const matches = useRows(teamMatchStatsQuery);
    const table = useRows(leagueTableQuery);

    const [venue, setVenue] = useState<MatchFilter["venue"]>("All");
    const [fromMatchday, setFromMatchday] = useState(1);
    const [toMatchday, setToMatchday] = useState(LEAGUE_PHASE_MATCHDAYS);
    const [zone, setZone] = useState<ZoneKey | "all">("all");
    const [x, setX] = useState<MetricKey>("possession");
    const [y, setY] = useState<MetricKey>("shots");
    const [rankBy, setRankBy] = useState<MetricKey>("ppm");
    const [sortBy, setSortBy] = useState<MetricKey>("ppm");

    // Team name, logo and current zone come from the league table.
    const teams = new Map<string, TeamInfo>(
        table.rows.map((row) => {
            const z = zoneOf(asNumber(row.position));
            return [asText(row.team_id), { name: asText(row.team), logo: asText(row.logo), zone: z.key, zoneColor: z.color }];
        }),
    );
    const inZone = (teamId: string) => zone === "all" || teams.get(teamId)?.zone === zone;

    const matchFilter = { venue, fromMatchday, toMatchday };
    const rows = filterMatches(matches.rows, matchFilter).filter((row) => inZone(asText(row.team_id)));
    const totals = [...totalsByTeam(rows).values()];

    const isLoading = matches.isLoading || table.isLoading;
    const error = matches.error ?? table.error;
    const matchdayOptions = Array.from({ length: LEAGUE_PHASE_MATCHDAYS }, (_, i) => ({ value: String(i + 1), label: `Matchday ${i + 1}` }));
    const metricOptions = METRICS.map((m) => ({ value: m.key, label: m.label }));

    // League-wide numbers for the selection (all team-matches together).
    const all = sumTotals(totals);

    return (
        <>
            <FilterBar>
                <Filter label="Venue">
                    {(["All", "Home", "Away"] as const).map((v) => (
                        <Chip key={v} active={venue === v} onClick={() => setVenue(v)}>{v}</Chip>
                    ))}
                </Filter>
                <Select
                    label="From"
                    value={String(fromMatchday)}
                    onChange={(v) => { setFromMatchday(Number(v)); if (Number(v) > toMatchday) setToMatchday(Number(v)); }}
                    options={matchdayOptions}
                />
                <Select
                    label="To"
                    value={String(toMatchday)}
                    onChange={(v) => { setToMatchday(Number(v)); if (Number(v) < fromMatchday) setFromMatchday(Number(v)); }}
                    options={matchdayOptions}
                />
                <Filter label="Teams (current table zone)">
                    <Chip active={zone === "all"} onClick={() => setZone("all")}>All</Chip>
                    {ZONES.map((z) => (
                        <Chip key={z.key} active={zone === z.key} onClick={() => setZone(z.key)}>{z.label}</Chip>
                    ))}
                </Filter>
            </FilterBar>

            {!isLoading && !error && (
                <KpiRow>
                    <Kpi label="Teams" value={totals.length} detail={`${all.matches} team-matches`} />
                    <Kpi label="Goals per team per match" value={metric("goalsFor").value(all).toFixed(2)} />
                    <Kpi label="Shot accuracy" value={`${metric("shotAccuracy").value(all).toFixed(1)}%`} detail="shots on target / shots" />
                    <Kpi label="Shot conversion" value={`${metric("conversion").value(all).toFixed(1)}%`} detail="goals / shots" />
                    <Kpi label="Pass accuracy" value={`${metric("passAccuracy").value(all).toFixed(1)}%`} detail={`${metric("passes").value(all).toFixed(0)} passes per match`} />
                </KpiRow>
            )}

            <div className="grid gap-6 xl:grid-cols-3">
                <Section
                    title={`${metric(y).label} vs ${metric(x).label.toLowerCase()}`}
                    subtitle="Dashed lines = average of the selected teams. Ring colour = current table zone. Click a logo to open the team."
                    isLoading={isLoading}
                    error={error}
                    className="xl:col-span-2"
                >
                    <div className="mb-3 flex flex-wrap gap-1">
                        {PRESETS.map((preset) => (
                            <Chip key={preset.label} active={preset.x === x && preset.y === y} onClick={() => { setX(preset.x); setY(preset.y); }}>
                                {preset.label}
                            </Chip>
                        ))}
                    </div>
                    <div className="mb-3 flex flex-wrap gap-4">
                        <Select label="X axis" value={x} onChange={(v) => setX(v as MetricKey)} options={metricOptions} />
                        <Select label="Y axis" value={y} onChange={(v) => setY(v as MetricKey)} options={metricOptions} />
                    </div>
                    <ScatterChart
                        points={totals.map((t) => ({
                            id: t.teamId,
                            label: teams.get(t.teamId)?.name ?? t.teamId,
                            logo: teams.get(t.teamId)?.logo ?? "",
                            color: teams.get(t.teamId)?.zoneColor,
                            x: metric(x).value(t),
                            y: metric(y).value(t),
                        }))}
                        xLabel={metric(x).label}
                        yLabel={metric(y).label}
                        xDecimals={metric(x).decimals}
                        yDecimals={metric(y).decimals}
                        onSelect={onSelectTeam}
                    />
                </Section>

                <div className="flex flex-col gap-6">
                    <Section
                        title="Ranking"
                        subtitle={metric(rankBy).higherIsBetter ? "Top 10 (higher is better)" : "Top 10 (lower is better)"}
                        isLoading={isLoading}
                        error={error}
                        className=""
                    >
                        <div className="mb-3">
                            <Select label="Metric" value={rankBy} onChange={(v) => setRankBy(v as MetricKey)} options={metricOptions} />
                        </div>
                        <BarList
                            decimals={metric(rankBy).decimals}
                            items={ranked(totals, rankBy).slice(0, 10).map((t) => ({
                                id: t.teamId,
                                label: <TeamName name={teams.get(t.teamId)?.name ?? t.teamId} logo={teams.get(t.teamId)?.logo} />,
                                value: metric(rankBy).value(t),
                            }))}
                        />
                    </Section>

                    <HomeAdvantage rows={filterMatches(matches.rows, { ...matchFilter, venue: "All" }).filter((r) => inZone(asText(r.team_id)))} teams={teams} isLoading={isLoading} error={error} />
                </div>
            </div>

            <Section title="All teams" subtitle="Click a column header to sort" isLoading={isLoading} error={error}>
                <div className="overflow-x-auto">
                    <table className="w-full text-300">
                        <thead>
                            <tr className="border-b border-border text-left text-muted-foreground">
                                <th className="p-2">#</th>
                                <th className="p-2">Team</th>
                                <th className="p-2 text-right">P</th>
                                {METRICS.map((m) => (
                                    <th key={m.key} className="p-2 text-right">
                                        <button type="button" onClick={() => setSortBy(m.key)} className={`hover:underline ${sortBy === m.key ? "font-semibold text-foreground" : ""}`}>
                                            {shortLabels[m.key]}{sortBy === m.key ? " ▾" : ""}
                                        </button>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {ranked(totals, sortBy).map((t, index) => (
                                <tr key={t.teamId} className="border-b border-border hover:bg-hover">
                                    <td className="p-2" style={{ boxShadow: `inset 4px 0 0 ${teams.get(t.teamId)?.zoneColor ?? "transparent"}` }}>
                                        <span className="pl-1">{index + 1}</span>
                                    </td>
                                    <td className="p-2 whitespace-nowrap">
                                        <TeamName name={teams.get(t.teamId)?.name ?? t.teamId} logo={teams.get(t.teamId)?.logo} onClick={() => onSelectTeam(t.teamId)} />
                                    </td>
                                    <td className="p-2 text-right">{t.matches}</td>
                                    {METRICS.map((m) => (
                                        <td key={m.key} className={`p-2 text-right ${sortBy === m.key ? "font-semibold" : ""}`}>{m.value(t).toFixed(m.decimals)}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Section>
        </>
    );
}

// Points per match at home minus away - which teams depend most on their own stadium.
function HomeAdvantage({ rows, teams, isLoading, error }: { rows: Row[]; teams: Map<string, TeamInfo>; isLoading: boolean; error?: Error }) {
    const home = totalsByTeam(rows.filter((r) => r.venue === "Home"));
    const away = totalsByTeam(rows.filter((r) => r.venue === "Away"));
    const ppm = metric("ppm");
    const items = [...home.values()]
        .filter((h) => away.has(h.teamId))
        .map((h) => ({ teamId: h.teamId, diff: ppm.value(h) - ppm.value(away.get(h.teamId)!) }))
        .sort((a, b) => b.diff - a.diff)
        .slice(0, 8);
    return (
        <Section title="Home advantage" subtitle="Points per match: home minus away (top 8)" isLoading={isLoading} error={error} className="">
            <BarList
                decimals={2}
                color="#d97706"
                items={items.map((item) => ({
                    id: item.teamId,
                    label: <TeamName name={teams.get(item.teamId)?.name ?? item.teamId} logo={teams.get(item.teamId)?.logo} />,
                    value: item.diff,
                }))}
            />
        </Section>
    );
}

// Teams sorted so that the best value for the metric comes first.
function ranked(totals: TeamTotals[], key: MetricKey): TeamTotals[] {
    const m = metric(key);
    return [...totals].sort((a, b) => (m.higherIsBetter ? m.value(b) - m.value(a) : m.value(a) - m.value(b)));
}

const shortLabels: Record<MetricKey, string> = {
    ppm: "PPM",
    goalsFor: "GF/m",
    goalsAgainst: "GA/m",
    goalDiff: "GD/m",
    possession: "Poss %",
    shots: "Shots/m",
    shotsOnTarget: "SoT/m",
    shotAccuracy: "Acc %",
    conversion: "Conv %",
    passes: "Passes/m",
    passAccuracy: "Pass %",
    corners: "Corners/m",
    fouls: "Fouls/m",
    cards: "Cards/m",
};
