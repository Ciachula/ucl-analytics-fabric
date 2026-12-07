import { useState, type ReactNode } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { leagueTableQuery, matchesQuery, topScorersQuery } from "@/queries";
import { asDate, asNumber, asText, toRows, type Row } from "@/lib/rows";

// Name of the connector added with `npx rayfin connector add` (see rayfin/rayfin.yml).
const CONNECTION = "ucl";

type Tab = "table" | "matches" | "scorers";

function App() {
    const [tab, setTab] = useState<Tab>("table");

    return (
        <div className="min-h-screen bg-background p-6 text-foreground">
            <header className="mb-6">
                <h1 className="text-600 font-semibold text-emphasis-foreground">UEFA Champions League 2026/27</h1>
                <p className="text-300 text-muted-foreground">League phase - data from ESPN, transformed with dbt in Microsoft Fabric</p>
            </header>

            <nav className="mb-6 flex gap-2">
                <TabButton active={tab === "table"} onClick={() => setTab("table")}>League table</TabButton>
                <TabButton active={tab === "matches"} onClick={() => setTab("matches")}>Matches</TabButton>
                <TabButton active={tab === "scorers"} onClick={() => setTab("scorers")}>Top scorers</TabButton>
            </nav>

            {tab === "table" && <LeagueTable />}
            {tab === "matches" && <Matches />}
            {tab === "scorers" && <TopScorers />}
        </div>
    );
}

// ---------- League table ----------

function LeagueTable() {
    const { data, isLoading, error } = useSemanticModelQuery({ connection: CONNECTION, query: leagueTableQuery });
    const rows = [...toRows(data)].sort((a, b) => asNumber(a.position) - asNumber(b.position));

    return (
        <Section title="League phase table" isLoading={isLoading} error={error}>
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
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={asText(row.team)} className={`border-b border-border ${zoneColor(asNumber(row.position))}`}>
                            <td className="p-2">{asText(row.position)}</td>
                            <td className="flex items-center gap-2 p-2">
                                {row.logo ? <img src={asText(row.logo)} alt="" className="h-5 w-5" /> : null}
                                {asText(row.team)}
                            </td>
                            <td className="p-2 text-right">{asText(row.played)}</td>
                            <td className="p-2 text-right">{asText(row.wins)}</td>
                            <td className="p-2 text-right">{asText(row.draws)}</td>
                            <td className="p-2 text-right">{asText(row.losses)}</td>
                            <td className="p-2 text-right">{asText(row.goals_for)}</td>
                            <td className="p-2 text-right">{asText(row.goals_against)}</td>
                            <td className="p-2 text-right">{asText(row.goal_difference)}</td>
                            <td className="p-2 text-right font-semibold">{asText(row.points)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <p className="mt-3 text-200 text-muted-foreground">
                Places 1-8: Round of 16 · Places 9-24: knockout play-offs · Places 25-36: eliminated
            </p>
        </Section>
    );
}

// Background colour for the qualification zones.
function zoneColor(position: number): string {
    if (position <= 8) return "bg-green-50";
    if (position <= 24) return "bg-blue-50";
    return "";
}

// ---------- Matches ----------

function Matches() {
    const { data, isLoading, error } = useSemanticModelQuery({ connection: CONNECTION, query: matchesQuery });
    const rows = toRows(data);

    // Group the matches by matchday: { 1: [...], 2: [...] }
    const matchdays = new Map<number, Row[]>();
    for (const row of rows) {
        const matchday = asNumber(row.matchday);
        matchdays.set(matchday, [...(matchdays.get(matchday) ?? []), row]);
    }
    const sortedMatchdays = [...matchdays.keys()].sort((a, b) => b - a); // latest matchday first

    return (
        <Section title="League phase matches" isLoading={isLoading} error={error}>
            {sortedMatchdays.map((matchday) => (
                <div key={matchday} className="mb-6">
                    <h3 className="mb-2 text-400 font-semibold">Matchday {matchday}</h3>
                    <ul className="divide-y divide-border rounded-lg border border-border">
                        {matchdays.get(matchday)!.map((row) => (
                            <li key={asText(row.match_id)} className="grid grid-cols-[100px_1fr_80px_1fr] items-center gap-2 p-2 text-300">
                                <span className="text-muted-foreground">{asDate(row.date)}</span>
                                <span className="text-right">{asText(row.home_team)}</span>
                                <span className="text-center font-semibold">
                                    {row.status === "pre" ? "vs" : `${asText(row.home_score)} : ${asText(row.away_score)}`}
                                </span>
                                <span>{asText(row.away_team)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </Section>
    );
}

// ---------- Top scorers ----------

function TopScorers() {
    const { data, isLoading, error } = useSemanticModelQuery({ connection: CONNECTION, query: topScorersQuery });
    const rows = [...toRows(data)]
        .sort((a, b) => asNumber(b.goals) - asNumber(a.goals) || asNumber(b.assists) - asNumber(a.assists))
        .slice(0, 15);

    return (
        <Section title="Top scorers" isLoading={isLoading} error={error}>
            <table className="w-full text-300">
                <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="p-2">#</th>
                        <th className="p-2">Player</th>
                        <th className="p-2">Team</th>
                        <th className="p-2 text-right">Goals</th>
                        <th className="p-2 text-right">Assists</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => (
                        <tr key={`${asText(row.player_name)}-${index}`} className="border-b border-border">
                            <td className="p-2">{index + 1}</td>
                            <td className="p-2">{asText(row.player_name)}</td>
                            <td className="p-2 text-muted-foreground">{asText(row.team)}</td>
                            <td className="p-2 text-right font-semibold">{asText(row.goals)}</td>
                            <td className="p-2 text-right">{asText(row.assists)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Section>
    );
}

// ---------- Shared building blocks ----------

function Section({ title, isLoading, error, children }: { title: string; isLoading: boolean; error?: Error; children: ReactNode }) {
    return (
        <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-4 text-visual-title font-semibold">{title}</h2>
            {isLoading && <p className="text-muted-foreground">Loading...</p>}
            {error && <p className="text-destructive">Could not load data: {error.message}</p>}
            {!isLoading && !error && children}
        </section>
    );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`rounded-lg px-4 py-2 text-300 font-semibold ${active ? "bg-brand text-on-brand" : "border border-border bg-card"}`}
        >
            {children}
        </button>
    );
}

export default App;
