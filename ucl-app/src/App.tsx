import { useState } from "react";
import { Kpi, KpiRow, TabButton, TeamName } from "@/components/ui";
import { asNumber, asText } from "@/lib/rows";
import { useRows } from "@/lib/use-rows";
import { LEAGUE_PHASE_MATCHDAYS, ZONES } from "@/lib/zones";
import { leagueTableQuery, matchesQuery, playersQuery } from "@/queries";
import { LeagueTable } from "@/views/LeagueTable";
import { MatchDetails } from "@/views/MatchDetails";
import { Matches } from "@/views/Matches";
import { Players } from "@/views/Players";
import { TeamProfile } from "@/views/TeamProfile";
import { TeamStats } from "@/views/TeamStats";

type Tab = "table" | "matches" | "players" | "teams";

// The app shell: header with season KPIs, tabs, and which view is shown.
// A selected match or team opens a detail view; "Back" returns to the tab.
function App() {
    const [tab, setTab] = useState<Tab>("table");
    const [matchId, setMatchId] = useState<string>();
    const [teamId, setTeamId] = useState<string>();

    function openTab(next: Tab) {
        setTab(next);
        setMatchId(undefined);
        setTeamId(undefined);
    }

    // Opening a match from a team profile keeps the team, so "Back" returns to the profile.
    let content;
    if (matchId) {
        content = <MatchDetails matchId={matchId} onBack={() => setMatchId(undefined)} />;
    } else if (teamId) {
        content = <TeamProfile teamId={teamId} onBack={() => setTeamId(undefined)} onSelectMatch={setMatchId} />;
    } else if (tab === "table") {
        content = <LeagueTable onSelectTeam={setTeamId} />;
    } else if (tab === "matches") {
        content = <Matches onSelectMatch={setMatchId} />;
    } else if (tab === "players") {
        content = <Players />;
    } else {
        content = <TeamStats onSelectTeam={setTeamId} />;
    }

    return (
        <div className="min-h-screen bg-muted/40 text-foreground">
            <div className="mx-auto max-w-[1600px] p-6">
                <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-600 font-semibold text-emphasis-foreground">UEFA Champions League 2026/27</h1>
                        <p className="text-300 text-muted-foreground">League phase dashboard - ESPN data, transformed with dbt in Microsoft Fabric</p>
                    </div>
                    <div className="flex flex-wrap gap-3 text-200 text-muted-foreground">
                        {ZONES.map((zone) => (
                            <span key={zone.key} className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full" style={{ background: zone.color }} />
                                {zone.from}-{zone.to} {zone.label}
                            </span>
                        ))}
                    </div>
                </header>

                <SeasonKpis />

                <nav className="mb-6 flex flex-wrap gap-2">
                    <TabButton active={tab === "table"} onClick={() => openTab("table")}>League table</TabButton>
                    <TabButton active={tab === "matches"} onClick={() => openTab("matches")}>Matches</TabButton>
                    <TabButton active={tab === "players"} onClick={() => openTab("players")}>Players</TabButton>
                    <TabButton active={tab === "teams"} onClick={() => openTab("teams")}>Team stats</TabButton>
                </nav>

                {content}
            </div>
        </div>
    );
}

// Season summary shown above every tab. The queries are shared with the views (served from the cache).
function SeasonKpis() {
    const matches = useRows(matchesQuery);
    const table = useRows(leagueTableQuery);
    const players = useRows(playersQuery);
    if (matches.isLoading || matches.error) return null;

    const finished = matches.rows.filter((row) => row.status === "post");
    const goals = finished.reduce((sum, row) => sum + asNumber(row.home_score) + asNumber(row.away_score), 0);
    const matchday = Math.max(0, ...finished.map((row) => asNumber(row.matchday)));
    const leader = table.rows.find((row) => asNumber(row.position) === 1);
    const topScorer = [...players.rows].sort((a, b) => asNumber(b.goals) - asNumber(a.goals))[0];

    return (
        <KpiRow>
            <Kpi
                label="Matchday"
                value={`${matchday} / ${LEAGUE_PHASE_MATCHDAYS}`}
                detail={<span className="block h-1.5 rounded bg-muted"><span className="block h-1.5 rounded bg-brand" style={{ width: `${(matchday / LEAGUE_PHASE_MATCHDAYS) * 100}%` }} /></span>}
            />
            <Kpi label="Matches played" value={finished.length} detail={`${goals} goals`} />
            <Kpi label="Goals per match" value={finished.length > 0 ? (goals / finished.length).toFixed(2) : "-"} />
            <Kpi
                label="Leader"
                value={leader ? <TeamName name={asText(leader.team)} logo={asText(leader.logo)} /> : "-"}
                detail={leader ? `${asText(leader.points)} pts` : undefined}
            />
            <Kpi
                label="Top scorer"
                value={topScorer ? asText(topScorer.player_name) : "-"}
                detail={topScorer ? `${asText(topScorer.goals)} goals · ${asText(topScorer.team)}` : undefined}
            />
        </KpiRow>
    );
}

export default App;
