import { BackButton, ResultBadge, Section, TeamName } from "@/components/ui";
import { asDate, asNumber, asText, asTime } from "@/lib/rows";
import { useRows } from "@/lib/use-rows";
import { leagueTableQuery, playersQuery, teamMatchesQuery } from "@/queries";

// Profile of one team: summary from the league table, form, matches and best players.
// The league table and player list are the same queries as in other tabs (served from the cache),
// filtered here to the selected team. Only the team's matches need a new query.
export function TeamProfile({ teamId, onBack, onSelectMatch }: {
    teamId: string;
    onBack: () => void;
    onSelectMatch: (matchId: string) => void;
}) {
    const table = useRows(leagueTableQuery);
    const players = useRows(playersQuery);
    const matches = useRows(teamMatchesQuery(teamId));

    const team = table.rows.find((row) => asText(row.team_id) === teamId);
    const teamMatches = [...matches.rows].sort((a, b) => asTime(b.date) - asTime(a.date)); // newest first
    const form = teamMatches.slice(0, 5).map((row) => asText(row.result));
    const teamPlayers = players.rows
        .filter((row) => asText(row.team_id) === teamId && asNumber(row.goals) + asNumber(row.assists) > 0)
        .sort((a, b) => asNumber(b.goals) - asNumber(a.goals) || asNumber(b.assists) - asNumber(a.assists));

    return (
        <>
            <BackButton onClick={onBack} />

            <Section title="Team" isLoading={table.isLoading} error={table.error}>
                {team && (
                    <div className="flex flex-wrap items-center gap-8">
                        <span className="text-600 font-semibold"><TeamName name={asText(team.team)} logo={asText(team.logo)} /></span>
                        <Stat label="Position" value={asText(team.position)} />
                        <Stat label="Points" value={asText(team.points)} />
                        <Stat label="W-D-L" value={`${asText(team.wins)}-${asText(team.draws)}-${asText(team.losses)}`} />
                        <Stat label="Goals" value={`${asText(team.goals_for)}:${asText(team.goals_against)}`} />
                        <div>
                            <div className="text-200 text-muted-foreground">Form (latest first)</div>
                            <div className="flex gap-1">{form.map((result, i) => <ResultBadge key={i} result={result} />)}</div>
                        </div>
                    </div>
                )}
            </Section>

            <Section title="Matches" isLoading={matches.isLoading} error={matches.error}>
                <table className="w-full text-300">
                    <thead>
                        <tr className="border-b border-border text-left text-muted-foreground">
                            <th className="p-2">Date</th>
                            <th className="p-2">Opponent</th>
                            <th className="p-2">Venue</th>
                            <th className="p-2 text-center">Score</th>
                            <th className="p-2 text-center">Result</th>
                            <th className="p-2 text-right">Possession %</th>
                            <th className="p-2 text-right">Shots</th>
                        </tr>
                    </thead>
                    <tbody>
                        {teamMatches.map((row) => (
                            <tr
                                key={asText(row.match_id)}
                                className="cursor-pointer border-b border-border hover:bg-hover"
                                onClick={() => onSelectMatch(asText(row.match_id))}
                            >
                                <td className="p-2">{asDate(row.date)}</td>
                                <td className="p-2">{asText(row.opponent)}</td>
                                <td className="p-2">{asText(row.venue)}</td>
                                <td className="p-2 text-center font-semibold">{asText(row.goals_for)}:{asText(row.goals_against)}</td>
                                <td className="p-2 text-center"><ResultBadge result={asText(row.result)} /></td>
                                <td className="p-2 text-right">{asNumber(row.possession).toFixed(1)}</td>
                                <td className="p-2 text-right">{asText(row.shots)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Section>

            <Section title="Goals and assists" isLoading={players.isLoading} error={players.error}>
                <table className="w-full text-300">
                    <thead>
                        <tr className="border-b border-border text-left text-muted-foreground">
                            <th className="p-2">Player</th>
                            <th className="p-2 text-right">Goals</th>
                            <th className="p-2 text-right">Assists</th>
                        </tr>
                    </thead>
                    <tbody>
                        {teamPlayers.map((row) => (
                            <tr key={asText(row.player_id)} className="border-b border-border">
                                <td className="p-2">{asText(row.player_name)}</td>
                                <td className="p-2 text-right">{asText(row.goals)}</td>
                                <td className="p-2 text-right">{asText(row.assists)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Section>
        </>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <div className="text-200 text-muted-foreground">{label}</div>
            <div className="text-500 font-semibold">{value}</div>
        </div>
    );
}
