import { BackButton, Section, TeamName } from "@/components/ui";
import { asDate, asNumber, asText, type Row } from "@/lib/rows";
import { useRows } from "@/lib/use-rows";
import { matchEventsQuery, matchesQuery, matchTeamStatsQuery } from "@/queries";

// Details of one match: score, timeline of events and a side-by-side stats comparison.
export function MatchDetails({ matchId, onBack }: { matchId: string; onBack: () => void }) {
    // The match list is already cached by the Matches view, so this does not cost an extra query.
    const matches = useRows(matchesQuery);
    const events = useRows(matchEventsQuery(matchId));
    const stats = useRows(matchTeamStatsQuery(matchId));

    const match = matches.rows.find((row) => asText(row.match_id) === matchId);
    if (!match) {
        return <Section title="Match" isLoading={matches.isLoading} error={matches.error}><BackButton onClick={onBack} /></Section>;
    }

    const homeId = asText(match.home_team_id);
    const homeStats = stats.rows.find((row) => asText(row.team_id) === homeId);
    const awayStats = stats.rows.find((row) => asText(row.team_id) !== homeId);
    const timeline = [...events.rows].sort((a, b) => asNumber(a.event_number) - asNumber(b.event_number));

    return (
        <>
            <BackButton onClick={onBack} />

            {/* Score header */}
            <Section title={`Matchday ${asText(match.matchday)} · ${asDate(match.date)} · ${asText(match.stadium)}, ${asText(match.city)}`}>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-500 font-semibold">
                    <span className="justify-self-end"><TeamName name={asText(match.home_team)} logo={asText(match.home_logo)} /></span>
                    <span className="text-700">{asText(match.home_score)} : {asText(match.away_score)}</span>
                    <TeamName name={asText(match.away_team)} logo={asText(match.away_logo)} />
                </div>
            </Section>

            {/* Timeline: home events on the left, away events on the right */}
            <Section title="Timeline" isLoading={events.isLoading} error={events.error}>
                <ul className="space-y-1 text-300">
                    {timeline.map((event) => {
                        const isHome = asText(event.team_id) === homeId;
                        return (
                            <li key={asText(event.event_number)} className="grid grid-cols-[1fr_60px_1fr] items-center gap-2">
                                <span className="text-right">{isHome ? <EventText event={event} /> : null}</span>
                                <span className="text-center font-semibold text-muted-foreground">{asText(event.minute_text)}</span>
                                <span>{isHome ? null : <EventText event={event} />}</span>
                            </li>
                        );
                    })}
                </ul>
            </Section>

            {/* Stats comparison */}
            <Section title="Match stats" isLoading={stats.isLoading} error={stats.error}>
                {homeStats && awayStats ? (
                    <div className="space-y-3">
                        <StatBar label="Possession %" home={asNumber(homeStats.possession)} away={asNumber(awayStats.possession)} />
                        <StatBar label="Shots" home={asNumber(homeStats.shots)} away={asNumber(awayStats.shots)} />
                        <StatBar label="Shots on target" home={asNumber(homeStats.shots_on_target)} away={asNumber(awayStats.shots_on_target)} />
                        <StatBar label="Corners" home={asNumber(homeStats.corners)} away={asNumber(awayStats.corners)} />
                        <StatBar label="Passes" home={asNumber(homeStats.passes)} away={asNumber(awayStats.passes)} />
                        <StatBar label="Fouls" home={asNumber(homeStats.fouls)} away={asNumber(awayStats.fouls)} />
                        <StatBar label="Yellow cards" home={asNumber(homeStats.yellow_cards)} away={asNumber(awayStats.yellow_cards)} />
                    </div>
                ) : (
                    <p className="text-muted-foreground">No stats for this match.</p>
                )}
            </Section>
        </>
    );
}

const icons: Record<string, string> = {
    "Goal": "⚽",
    "Own goal": "⚽ (OG)",
    "Yellow card": "🟨",
    "Red card": "🟥",
    "Substitution": "🔄",
};

function EventText({ event }: { event: Row }) {
    const category = asText(event.category);
    // The second player is the assist for a goal, or the other player of a substitution.
    let extra = "";
    if (event.second_player && category === "Goal") extra = ` (assist: ${asText(event.second_player)})`;
    if (event.second_player && category === "Substitution") extra = ` ↔ ${asText(event.second_player)}`;
    return <span>{icons[category] ?? ""} {asText(event.player)}<span className="text-muted-foreground">{extra}</span></span>;
}

// Two bars that together make 100%: home share on the left, away share on the right.
function StatBar({ label, home, away }: { label: string; home: number; away: number }) {
    const total = home + away;
    const homeShare = total > 0 ? (home / total) * 100 : 50;
    return (
        <div className="text-300">
            <div className="mb-1 flex justify-between">
                <span className="font-semibold">{home}</span>
                <span className="text-muted-foreground">{label}</span>
                <span className="font-semibold">{away}</span>
            </div>
            <div className="flex h-2 overflow-hidden rounded bg-gray-200">
                <div className="bg-brand" style={{ width: `${homeShare}%` }} />
                <div className="bg-red-500" style={{ width: `${100 - homeShare}%` }} />
            </div>
        </div>
    );
}
