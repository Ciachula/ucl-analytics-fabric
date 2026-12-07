// DAX queries sent to the semantic model through the "ucl" connector.
// Each query returns a small table. Column names are set with SELECTCOLUMNS / ADDCOLUMNS / SUMMARIZECOLUMNS.
// Tip: write and test a query in Fabric first (semantic model -> "Write DAX queries"), then paste it here.

// League phase table - one row per team (already ranked by dbt in league_table).
export const leagueTableQuery = `
EVALUATE
SELECTCOLUMNS(
    league_table,
    "position", league_table[position],
    "team_id", league_table[team_id],
    "team", league_table[team_name],
    "logo", league_table[logo_url],
    "played", league_table[played],
    "wins", league_table[wins],
    "draws", league_table[draws],
    "losses", league_table[losses],
    "goals_for", league_table[goals_for],
    "goals_against", league_table[goals_against],
    "goal_difference", league_table[goal_difference],
    "points", league_table[points]
)`;

// League phase matches with team names (LOOKUPVALUE finds the name in dim_team by id).
export const matchesQuery = `
EVALUATE
SELECTCOLUMNS(
    FILTER(fact_match, fact_match[phase] = "league-phase"),
    "match_id", fact_match[match_id],
    "matchday", fact_match[matchday],
    "date", fact_match[match_date],
    "home_team_id", fact_match[home_team_id],
    "away_team_id", fact_match[away_team_id],
    "home_team", LOOKUPVALUE(dim_team[team_name], dim_team[team_id], fact_match[home_team_id]),
    "away_team", LOOKUPVALUE(dim_team[team_name], dim_team[team_id], fact_match[away_team_id]),
    "home_logo", LOOKUPVALUE(dim_team[logo_url], dim_team[team_id], fact_match[home_team_id]),
    "away_logo", LOOKUPVALUE(dim_team[logo_url], dim_team[team_id], fact_match[away_team_id]),
    "home_score", fact_match[home_score],
    "away_score", fact_match[away_score],
    "status", fact_match[status],
    "stadium", fact_match[stadium],
    "city", fact_match[city]
)`;

// Player totals for the season: one row per player.
export const playersQuery = `
EVALUATE
ADDCOLUMNS(
    SUMMARIZECOLUMNS(
        dim_player[player_id],
        dim_player[player_name],
        dim_player[team_id],
        dim_player[position],
        "matches", CALCULATE(COUNTROWS(fact_player_match), fact_player_match[played] = TRUE()),
        "goals", SUM(fact_player_match[goals]),
        "assists", SUM(fact_player_match[assists]),
        "shots", SUM(fact_player_match[shots]),
        "yellow_cards", SUM(fact_player_match[yellow_cards]),
        "red_cards", SUM(fact_player_match[red_cards])
    ),
    "team", LOOKUPVALUE(dim_team[team_name], dim_team[team_id], dim_player[team_id])
)`;

// Every league phase match from each team's point of view (2 rows per match) with all team stats.
// Team stats, form and the home/away analysis are calculated from these rows in the browser.
export const teamMatchStatsQuery = `
EVALUATE
SELECTCOLUMNS(
    FILTER(fact_team_match, fact_team_match[phase] = "league-phase"),
    "match_id", fact_team_match[match_id],
    "matchday", fact_team_match[matchday],
    "team_id", fact_team_match[team_id],
    "opponent_id", fact_team_match[opponent_id],
    "venue", fact_team_match[venue_type],
    "goals_for", fact_team_match[goals_for],
    "goals_against", fact_team_match[goals_against],
    "result", fact_team_match[result],
    "points", fact_team_match[points],
    "possession", fact_team_match[possession_pct],
    "shots", fact_team_match[shots],
    "shots_on_target", fact_team_match[shots_on_target],
    "corners", fact_team_match[corners],
    "fouls", fact_team_match[fouls],
    "yellow_cards", fact_team_match[yellow_cards],
    "red_cards", fact_team_match[red_cards],
    "passes", fact_team_match[passes],
    "accurate_passes", fact_team_match[accurate_passes]
)`;

// Position group of every player (Goalkeeper / Defender / Midfielder / Forward, from dim_player).
// A separate query on purpose: if the semantic model does not have the column yet,
// only this query fails and the Players view still works without the position filter.
export const playerProfilesQuery = `
EVALUATE
SELECTCOLUMNS(
    dim_player,
    "player_id", dim_player[player_id],
    "position_group", dim_player[position_group]
)`;

// ESPN ids are numbers stored as text. We check that before putting an id into a query,
// so a query can never be changed by an unexpected value.
function safeId(id: string): string {
    if (!/^\d+$/.test(id)) throw new Error(`Invalid id: ${id}`);
    return id;
}

// Events of one match (goals, cards, substitutions) in the order they happened.
export function matchEventsQuery(matchId: string): string {
    return `
EVALUATE
SELECTCOLUMNS(
    FILTER(
        fact_match_event,
        fact_match_event[match_id] = "${safeId(matchId)}" && fact_match_event[event_category] <> "Other"
    ),
    "event_number", fact_match_event[event_number],
    "minute_text", fact_match_event[minute_text],
    "category", fact_match_event[event_category],
    "team_id", fact_match_event[team_id],
    "player", fact_match_event[player_name],
    "second_player", fact_match_event[second_player_name]
)`;
}

// Stats of both teams in one match.
export function matchTeamStatsQuery(matchId: string): string {
    return `
EVALUATE
SELECTCOLUMNS(
    FILTER(fact_team_match, fact_team_match[match_id] = "${safeId(matchId)}"),
    "team_id", fact_team_match[team_id],
    "possession", fact_team_match[possession_pct],
    "shots", fact_team_match[shots],
    "shots_on_target", fact_team_match[shots_on_target],
    "corners", fact_team_match[corners],
    "fouls", fact_team_match[fouls],
    "yellow_cards", fact_team_match[yellow_cards],
    "passes", fact_team_match[passes]
)`;
}

// All finished matches of one team, with the opponent's name.
export function teamMatchesQuery(teamId: string): string {
    return `
EVALUATE
SELECTCOLUMNS(
    FILTER(fact_team_match, fact_team_match[team_id] = "${safeId(teamId)}"),
    "match_id", fact_team_match[match_id],
    "date", fact_team_match[match_date],
    "matchday", fact_team_match[matchday],
    "venue", fact_team_match[venue_type],
    "opponent", LOOKUPVALUE(dim_team[team_name], dim_team[team_id], fact_team_match[opponent_id]),
    "goals_for", fact_team_match[goals_for],
    "goals_against", fact_team_match[goals_against],
    "result", fact_team_match[result],
    "possession", fact_team_match[possession_pct],
    "shots", fact_team_match[shots]
)`;
}
