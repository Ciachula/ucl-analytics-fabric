import { useState } from "react";
import { Chip, Filter, FilterBar, Kpi, KpiRow, Section, Select, TeamName } from "@/components/ui";
import { asDate, asNumber, asText, type Row } from "@/lib/rows";
import { useRows } from "@/lib/use-rows";
import { LEAGUE_PHASE_MATCHDAYS } from "@/lib/zones";
import { matchesQuery } from "@/queries";

type Outcome = "all" | "home" | "draw" | "away";

// League phase matches with filters (matchday, team, result) and a summary of the selection.
// Clicking a finished match opens its details.
export function Matches({ onSelectMatch }: { onSelectMatch: (matchId: string) => void }) {
    const { rows, isLoading, error } = useRows(matchesQuery);
    const [matchday, setMatchday] = useState<number | "all">("all");
    const [teamId, setTeamId] = useState("all");
    const [outcome, setOutcome] = useState<Outcome>("all");

    const playedMatchdays = new Set(rows.map((row) => asNumber(row.matchday)));
    const teams = teamOptions(rows);

    const filtered = rows.filter((row) => {
        if (matchday !== "all" && asNumber(row.matchday) !== matchday) return false;
        if (teamId !== "all" && asText(row.home_team_id) !== teamId && asText(row.away_team_id) !== teamId) return false;
        return outcome === "all" || outcomeOf(row) === outcome;
    });

    // Group the matches by matchday: { 1: [...], 2: [...] }, latest matchday first.
    const matchdays = new Map<number, Row[]>();
    for (const row of filtered) {
        const md = asNumber(row.matchday);
        matchdays.set(md, [...(matchdays.get(md) ?? []), row]);
    }
    const sortedMatchdays = [...matchdays.keys()].sort((a, b) => b - a);

    const finished = filtered.filter((row) => row.status === "post");
    const goals = finished.reduce((sum, row) => sum + asNumber(row.home_score) + asNumber(row.away_score), 0);
    const count = (o: Outcome) => finished.filter((row) => outcomeOf(row) === o).length;
    const share = (n: number) => (finished.length > 0 ? `${Math.round((n / finished.length) * 100)}%` : "-");

    return (
        <>
            <FilterBar>
                <Filter label="Matchday">
                    <Chip active={matchday === "all"} onClick={() => setMatchday("all")}>All</Chip>
                    {Array.from({ length: LEAGUE_PHASE_MATCHDAYS }, (_, i) => i + 1).map((md) => (
                        <Chip key={md} active={matchday === md} disabled={!playedMatchdays.has(md)} onClick={() => setMatchday(md)}>
                            MD {md}
                        </Chip>
                    ))}
                </Filter>
                <Select
                    label="Team"
                    value={teamId}
                    onChange={setTeamId}
                    options={[{ value: "all", label: "All teams" }, ...teams]}
                />
                <Filter label="Result">
                    <Chip active={outcome === "all"} onClick={() => setOutcome("all")}>All</Chip>
                    <Chip active={outcome === "home"} onClick={() => setOutcome("home")}>Home win</Chip>
                    <Chip active={outcome === "draw"} onClick={() => setOutcome("draw")}>Draw</Chip>
                    <Chip active={outcome === "away"} onClick={() => setOutcome("away")}>Away win</Chip>
                </Filter>
            </FilterBar>

            {!isLoading && !error && (
                <KpiRow>
                    <Kpi label="Matches" value={finished.length} detail={matchday === "all" ? "all matchdays" : `matchday ${matchday}`} />
                    <Kpi label="Goals" value={goals} detail={`${finished.length > 0 ? (goals / finished.length).toFixed(2) : "0"} per match`} />
                    <Kpi label="Home wins" value={count("home")} detail={share(count("home"))} color="#16a34a" />
                    <Kpi label="Draws" value={count("draw")} detail={share(count("draw"))} color="#6b7280" />
                    <Kpi label="Away wins" value={count("away")} detail={share(count("away"))} color="#2563eb" />
                </KpiRow>
            )}

            <Section title="League phase matches" isLoading={isLoading} error={error}>
                {sortedMatchdays.length === 0 && <p className="text-muted-foreground">No matches for the selected filters.</p>}
                {sortedMatchdays.map((md) => (
                    <div key={md} className="mb-6 last:mb-0">
                        <h3 className="mb-2 text-400 font-semibold">Matchday {md}</h3>
                        <ul className="divide-y divide-border rounded-lg border border-border">
                            {matchdays.get(md)!.map((row) => (
                                <MatchRow key={asText(row.match_id)} row={row} highlightTeam={teamId} onClick={() => onSelectMatch(asText(row.match_id))} />
                            ))}
                        </ul>
                    </div>
                ))}
            </Section>
        </>
    );
}

function outcomeOf(row: Row): Outcome {
    const home = asNumber(row.home_score);
    const away = asNumber(row.away_score);
    if (home > away) return "home";
    if (home < away) return "away";
    return "draw";
}

// All teams that appear in the matches, sorted by name.
function teamOptions(rows: Row[]): { value: string; label: string }[] {
    const names = new Map<string, string>();
    for (const row of rows) {
        names.set(asText(row.home_team_id), asText(row.home_team));
        names.set(asText(row.away_team_id), asText(row.away_team));
    }
    return [...names].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
}

function MatchRow({ row, highlightTeam, onClick }: { row: Row; highlightTeam: string; onClick: () => void }) {
    const finished = row.status === "post";
    const outcome = outcomeOf(row);
    // The winner is shown in bold.
    const homeClass = finished && outcome === "home" ? "font-semibold" : "";
    const awayClass = finished && outcome === "away" ? "font-semibold" : "";
    const mark = (id: unknown) => (highlightTeam !== "all" && asText(id) === highlightTeam ? "underline decoration-2 underline-offset-4" : "");
    return (
        <li>
            <button
                type="button"
                disabled={!finished}
                onClick={onClick}
                className="grid w-full grid-cols-[90px_1fr_70px_1fr] items-center gap-2 p-2 text-left text-300 enabled:hover:bg-hover md:grid-cols-[110px_1fr_80px_1fr_180px]"
            >
                <span className="text-muted-foreground">{asDate(row.date)}</span>
                <span className={`justify-self-end ${homeClass} ${mark(row.home_team_id)}`}><TeamName name={asText(row.home_team)} logo={asText(row.home_logo)} /></span>
                <span className="text-center font-semibold">
                    {finished ? `${asText(row.home_score)} : ${asText(row.away_score)}` : "vs"}
                </span>
                <span className={`${awayClass} ${mark(row.away_team_id)}`}><TeamName name={asText(row.away_team)} logo={asText(row.away_logo)} /></span>
                <span className="hidden truncate text-200 text-muted-foreground md:block">{asText(row.stadium)}</span>
            </button>
        </li>
    );
}
