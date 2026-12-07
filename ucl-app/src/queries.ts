// DAX queries sent to the semantic model through the "ucl" connector.
// Every query returns a small table; the column names are set with SELECTCOLUMNS / ADDCOLUMNS.

// League phase table - one row per team (already ranked by dbt in league_table).
export const leagueTableQuery = `
EVALUATE
SELECTCOLUMNS(
    league_table,
    "position", league_table[position],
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
    "home_team", LOOKUPVALUE(dim_team[team_name], dim_team[team_id], fact_match[home_team_id]),
    "away_team", LOOKUPVALUE(dim_team[team_name], dim_team[team_id], fact_match[away_team_id]),
    "home_score", fact_match[home_score],
    "away_score", fact_match[away_score],
    "status", fact_match[status]
)`;

// Top scorers: goals and assists summed per player, top 15 by goals.
export const topScorersQuery = `
EVALUATE
TOPN(
    15,
    ADDCOLUMNS(
        SUMMARIZECOLUMNS(
            dim_player[player_name],
            dim_player[team_id],
            "goals", SUM(fact_player_match[goals]),
            "assists", SUM(fact_player_match[assists])
        ),
        "team", LOOKUPVALUE(dim_team[team_name], dim_team[team_id], dim_player[team_id])
    ),
    [goals], DESC
)`;
