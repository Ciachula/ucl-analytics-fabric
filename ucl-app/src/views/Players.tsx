import { useState } from "react";
import { BarList, Chip, Filter, FilterBar, Section, Select } from "@/components/ui";
import { asNumber, asText, type Row } from "@/lib/rows";
import { useRows } from "@/lib/use-rows";
import { playerProfilesQuery, playersQuery } from "@/queries";

// The stat used to rank players. The keys are the column names returned by playersQuery.
type Ranking = "goals" | "assists" | "shots" | "yellow_cards";

const rankingLabels: Record<Ranking, string> = {
    goals: "Goals",
    assists: "Assists",
    shots: "Shots",
    yellow_cards: "Yellow cards",
};

const POSITION_GROUPS = ["Goalkeeper", "Defender", "Midfielder", "Forward"];

// Player rankings with filters (name, team, position) and a breakdown by team and position.
// Stats come from playersQuery; the position group from playerProfilesQuery.
export function Players() {
    const [ranking, setRanking] = useState<Ranking>("goals");
    const [search, setSearch] = useState("");
    const [team, setTeam] = useState("all");
    const [position, setPosition] = useState("all");

    const { rows, isLoading, error } = useRows(playersQuery);
    const profiles = useRows(playerProfilesQuery);
    const hasPositions = !profiles.error && profiles.rows.length > 0;

    // Join the position group to every player row (by player_id).
    const profileById = new Map(profiles.rows.map((row) => [asText(row.player_id), row]));
    const players: Row[] = rows.map((row) => ({ ...profileById.get(asText(row.player_id)), ...row }));

    const filtered = players.filter((row) => {
        if (search && !asText(row.player_name).toLowerCase().includes(search.toLowerCase())) return false;
        if (team !== "all" && asText(row.team) !== team) return false;
        return position === "all" || asText(row.position_group) === position;
    });

    const top = [...filtered]
        .filter((row) => asNumber(row[ranking]) > 0)
        .sort((a, b) => asNumber(b[ranking]) - asNumber(a[ranking]) || asNumber(a.matches) - asNumber(b.matches))
        .slice(0, 25);

    const teams = [...new Set(players.map((r) => asText(r.team)).filter(Boolean))].sort().map((v) => ({ value: v, label: v }));

    return (
        <>
            <FilterBar>
                <label className="flex flex-col gap-1 text-200 text-muted-foreground">
                    Search player
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="e.g. Mbappé"
                        className="rounded-lg border border-border bg-card px-3 py-1.5 text-300 text-foreground"
                    />
                </label>
                <Select label="Team" value={team} onChange={setTeam} options={[{ value: "all", label: "All teams" }, ...teams]} />
                {hasPositions && (
                    <Filter label="Position">
                        <Chip active={position === "all"} onClick={() => setPosition("all")}>All</Chip>
                        {POSITION_GROUPS.map((group) => (
                            <Chip key={group} active={position === group} onClick={() => setPosition(group)}>{group}</Chip>
                        ))}
                    </Filter>
                )}
            </FilterBar>

            <div className="grid gap-6 xl:grid-cols-3">
                <Section
                    title={`Top players - ${rankingLabels[ranking]}`}
                    subtitle={`${filtered.length} players match the filters`}
                    isLoading={isLoading}
                    error={error}
                    className="xl:col-span-2"
                    actions={
                        <div className="flex flex-wrap gap-1">
                            {(Object.keys(rankingLabels) as Ranking[]).map((key) => (
                                <Chip key={key} active={ranking === key} onClick={() => setRanking(key)}>{rankingLabels[key]}</Chip>
                            ))}
                        </div>
                    }
                >
                    <div className="overflow-x-auto">
                        <table className="w-full text-300">
                            <thead>
                                <tr className="border-b border-border text-left text-muted-foreground">
                                    <th className="p-2">#</th>
                                    <th className="p-2">Player</th>
                                    <th className="p-2">Team</th>
                                    {hasPositions && <th className="p-2">Position</th>}
                                    <th className="p-2 text-right">Matches</th>
                                    <th className="p-2 text-right">Goals</th>
                                    <th className="p-2 text-right">Assists</th>
                                    <th className="p-2 text-right">Shots</th>
                                    <th className="p-2 text-right">🟨</th>
                                    <th className="p-2 text-right">🟥</th>
                                </tr>
                            </thead>
                            <tbody>
                                {top.map((row, index) => (
                                    <tr key={asText(row.player_id)} className="border-b border-border hover:bg-hover">
                                        <td className="p-2">{index + 1}</td>
                                        <td className="p-2 font-semibold">{asText(row.player_name)}</td>
                                        <td className="p-2 text-muted-foreground">{asText(row.team)}</td>
                                        {hasPositions && <td className="p-2 text-muted-foreground">{asText(row.position_group)}</td>}
                                        <td className="p-2 text-right">{asText(row.matches)}</td>
                                        <td className="p-2 text-right">{asText(row.goals)}</td>
                                        <td className="p-2 text-right">{asText(row.assists)}</td>
                                        <td className="p-2 text-right">{asText(row.shots)}</td>
                                        <td className="p-2 text-right">{asText(row.yellow_cards)}</td>
                                        <td className="p-2 text-right">{asText(row.red_cards)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {top.length === 0 && <p className="p-2 text-muted-foreground">No players match the filters.</p>}
                    </div>
                </Section>

                <div className="flex flex-col gap-6">
                    <Section title={`${rankingLabels[ranking]} by team`} subtitle="Top 10 teams" isLoading={isLoading} error={error} className="">
                        <BarList items={groupBy(filtered, "team", (row) => asNumber(row[ranking]), 10)} color="#16a34a" />
                    </Section>
                    {hasPositions && (
                        <Section title={`${rankingLabels[ranking]} by position`} isLoading={isLoading} error={error} className="">
                            <BarList items={groupBy(filtered, "position_group", (row) => asNumber(row[ranking]), 5)} />
                        </Section>
                    )}
                </div>
            </div>
        </>
    );
}

// Sum a value per group (e.g. per team) and return the top n for a BarList.
function groupBy(rows: Row[], column: string, value: (row: Row) => number, n: number) {
    const sums = new Map<string, number>();
    for (const row of rows) {
        const key = asText(row[column]) || "Unknown";
        sums.set(key, (sums.get(key) ?? 0) + value(row));
    }
    return [...sums]
        .filter(([, sum]) => sum > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, n)
        .map(([key, sum]) => ({ id: key, label: key, value: sum }));
}
