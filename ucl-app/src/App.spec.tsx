// Smoke test: renders every view with fake query results (no Fabric connection needed).
// Run with: npm test
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import App from "@/App";

// A fake result in the same shape the connector returns: columns + rows as arrays.
function table(columns: string[], rows: unknown[][]) {
    return {
        data: { status: "success", table: { columns: columns.map((name) => ({ name: `[${name}]`, dataType: "unknown" })), rows } },
        isLoading: false,
        error: undefined,
        refetch: vi.fn(),
    };
}

const leagueTable = table(
    ["position", "team_id", "team", "logo", "played", "wins", "draws", "losses", "goals_for", "goals_against", "goal_difference", "points"],
    [
        [1, "86", "Real Madrid", "", 5, 5, 0, 0, 18, 8, 10, 15],
        [2, "160", "Paris Saint-Germain", "", 5, 4, 1, 0, 22, 7, 15, 13],
        [8, "364", "Liverpool", "", 5, 3, 0, 2, 12, 9, 3, 9],
        [9, "83", "Barcelona", "", 5, 2, 2, 1, 11, 8, 3, 8],
        [30, "887", "Underdogs FC", "", 5, 0, 1, 4, 3, 14, -11, 1],
    ],
);
const matches = table(
    ["match_id", "matchday", "date", "home_team_id", "away_team_id", "home_team", "away_team", "home_logo", "away_logo", "home_score", "away_score", "status", "stadium", "city"],
    [
        ["101", 5, "2026-11-25", "86", "160", "Real Madrid", "Paris Saint-Germain", "", "", 2, 1, "post", "Bernabeu", "Madrid"],
        ["102", 4, "2026-11-04", "364", "83", "Liverpool", "Barcelona", "", "", 1, 1, "post", "Anfield", "Liverpool"],
    ],
);
const players = table(
    ["player_id", "player_name", "team_id", "position", "matches", "goals", "assists", "shots", "yellow_cards", "red_cards", "team"],
    [
        ["9", "Striker One", "86", "F", 5, 6, 2, 20, 1, 0, "Real Madrid"],
        ["10", "Winger Two", "160", "LM", 5, 3, 4, 12, 0, 0, "Paris Saint-Germain"],
    ],
);
const profiles = table(
    ["player_id", "position_group"],
    [["9", "Forward"], ["10", "Midfielder"]],
);
const teamMatchStats = table(
    ["match_id", "matchday", "team_id", "opponent_id", "venue", "goals_for", "goals_against", "result", "points",
        "possession", "shots", "shots_on_target", "corners", "fouls", "yellow_cards", "red_cards", "passes", "accurate_passes"],
    [
        ["101", 5, "86", "160", "Home", 2, 1, "W", 3, 55, 12, 5, 4, 9, 0, 0, 500, 450],
        ["101", 5, "160", "86", "Away", 1, 2, "L", 0, 45, 8, 3, 2, 11, 1, 0, 400, 340],
        ["102", 4, "364", "83", "Home", 1, 1, "D", 1, 48, 10, 4, 5, 10, 2, 0, 450, 390],
        ["102", 4, "83", "364", "Away", 1, 1, "D", 1, 52, 11, 3, 3, 12, 1, 1, 480, 420],
    ],
);
const events = table(
    ["event_number", "minute_text", "category", "team_id", "player", "second_player"],
    [[2, "31'", "Goal", "86", "Striker One", "Playmaker"], [5, "67'", "Yellow card", "160", "Defender", null]],
);
const matchStats = table(
    ["team_id", "possession", "shots", "shots_on_target", "corners", "fouls", "yellow_cards", "passes"],
    [["86", 55, 12, 5, 4, 9, 0, 500], ["160", 45, 8, 3, 2, 11, 1, 400]],
);
const teamMatches = table(
    ["match_id", "date", "matchday", "venue", "opponent", "goals_for", "goals_against", "result", "possession", "shots"],
    [["101", "2026-11-25", 5, "Home", "Paris Saint-Germain", 2, 1, "W", 55, 12]],
);

// Pick the fake result by looking at the DAX text.
vi.mock("@/hooks/use-semantic-model-query", () => ({
    useSemanticModelQuery: ({ query }: { query: string }) => {
        if (query.includes("fact_match_event")) return events;
        if (query.includes("FILTER(fact_team_match, fact_team_match[match_id]")) return matchStats;
        if (query.includes("FILTER(fact_team_match, fact_team_match[team_id]")) return teamMatches;
        if (query.includes("FILTER(fact_team_match, fact_team_match[phase]")) return teamMatchStats;
        if (query.includes("league_table")) return leagueTable;
        if (query.includes("position_group")) return profiles;
        if (query.includes("dim_player")) return players;
        return matches;
    },
}));

describe("App", () => {
    it("shows season KPIs and the league table with qualification zones", () => {
        render(<App />);
        expect(screen.getByText("League phase table")).toBeInTheDocument();
        expect(screen.getByText("5 / 8")).toBeInTheDocument(); // matchday KPI
        expect(screen.getByText("Race for qualification")).toBeInTheDocument();
        // Liverpool (8th) and Barcelona (9th) are on both sides of the top-8 line.
        expect(screen.getByText("8. Liverpool (9)")).toBeInTheDocument();
        expect(screen.getByText("9. Barcelona (8)")).toBeInTheDocument();
    });

    it("filters the league table by zone and opens a team profile", () => {
        render(<App />);
        fireEvent.click(screen.getAllByRole("button", { name: "Eliminated" })[0]);
        const tableSection = screen.getByText("League phase table").closest("section")!;
        expect(within(tableSection).getByText("Underdogs FC")).toBeInTheDocument();
        expect(within(tableSection).queryByText("Real Madrid")).not.toBeInTheDocument();

        fireEvent.click(screen.getAllByRole("button", { name: "All" })[0]);
        fireEvent.click(within(tableSection).getByText("Real Madrid"));
        expect(screen.getByText("Form (latest first)")).toBeInTheDocument();
        const scorers = screen.getByText("Goals and assists").closest("section")!;
        expect(within(scorers).getByText("Striker One")).toBeInTheDocument();
    });

    it("filters matches by matchday and opens match details", () => {
        render(<App />);
        fireEvent.click(screen.getByText("Matches"));
        expect(screen.getByText("Matchday 5")).toBeInTheDocument();
        expect(screen.getByText("Matchday 4")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "MD 4" }));
        expect(screen.queryByText("Matchday 5")).not.toBeInTheDocument();
        expect(screen.getByText("1 : 1")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "MD 5" }));
        fireEvent.click(screen.getByText("2 : 1"));
        expect(screen.getByText("Timeline")).toBeInTheDocument();
        expect(screen.getByText("Possession %")).toBeInTheDocument();
    });

    it("shows players and filters by position", () => {
        render(<App />);
        fireEvent.click(screen.getByRole("button", { name: "Players" }));
        expect(screen.getAllByText("Striker One").length).toBeGreaterThan(0);

        fireEvent.click(screen.getByRole("button", { name: "Midfielder" }));
        const ranking = screen.getByText(/^Top players/).closest("section")!;
        expect(within(ranking).getByText("Winger Two")).toBeInTheDocument();
        expect(within(ranking).queryByText("Striker One")).not.toBeInTheDocument();
    });

    it("shows team stats analyses and filters by venue", () => {
        render(<App />);
        fireEvent.click(screen.getByRole("button", { name: "Team stats" }));
        expect(screen.getByText("Shots per match vs possession %")).toBeInTheDocument();
        expect(screen.getByText("Home advantage")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Attack vs defence" }));
        expect(screen.getByText("Goals conceded per match vs goals scored per match")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Home" }));
        const allTeams = screen.getByText("All teams").closest("section")!;
        expect(within(allTeams).getByText("Real Madrid")).toBeInTheDocument();
        expect(within(allTeams).queryByText("Paris Saint-Germain")).not.toBeInTheDocument(); // PSG only played away
    });
});
