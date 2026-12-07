// Team metrics calculated in the browser from teamMatchStatsQuery (one row = one team in one match).
// Because the raw rows are in memory, filters (venue, matchdays, zone) need no extra DAX query.
import { asNumber, asText, type Row } from "@/lib/rows";

export interface TeamTotals {
    teamId: string;
    matches: number;
    statMatches: number; // matches with ESPN team stats (possession, shots...)
    wins: number;
    draws: number;
    losses: number;
    points: number;
    goalsFor: number;
    goalsAgainst: number;
    possession: number; // sum of possession %, divided by statMatches for the average
    shots: number;
    shotsOnTarget: number;
    corners: number;
    fouls: number;
    yellowCards: number;
    redCards: number;
    passes: number;
    accuratePasses: number;
}

export interface MatchFilter {
    venue: "All" | "Home" | "Away";
    fromMatchday: number;
    toMatchday: number;
}

export function filterMatches(rows: Row[], filter: MatchFilter): Row[] {
    return rows.filter((row) => {
        const matchday = asNumber(row.matchday);
        if (matchday < filter.fromMatchday || matchday > filter.toMatchday) return false;
        return filter.venue === "All" || asText(row.venue) === filter.venue;
    });
}

export function emptyTotals(teamId: string): TeamTotals {
    return {
        teamId, matches: 0, statMatches: 0, wins: 0, draws: 0, losses: 0, points: 0, goalsFor: 0, goalsAgainst: 0,
        possession: 0, shots: 0, shotsOnTarget: 0, corners: 0, fouls: 0, yellowCards: 0, redCards: 0, passes: 0, accuratePasses: 0,
    };
}

// Add up the totals of several teams (league-wide numbers for the KPI row).
export function sumTotals(totals: TeamTotals[]): TeamTotals {
    const sum = emptyTotals("all");
    for (const t of totals) {
        for (const key of Object.keys(sum) as (keyof TeamTotals)[]) {
            if (key !== "teamId") (sum[key] as number) += t[key] as number;
        }
    }
    return sum;
}

// Sum the match rows per team.
export function totalsByTeam(rows: Row[]): Map<string, TeamTotals> {
    const totals = new Map<string, TeamTotals>();
    for (const row of rows) {
        const teamId = asText(row.team_id);
        let t = totals.get(teamId);
        if (!t) {
            t = emptyTotals(teamId);
            totals.set(teamId, t);
        }
        t.matches += 1;
        t.points += asNumber(row.points);
        t.goalsFor += asNumber(row.goals_for);
        t.goalsAgainst += asNumber(row.goals_against);
        if (row.result === "W") t.wins += 1;
        if (row.result === "D") t.draws += 1;
        if (row.result === "L") t.losses += 1;
        if (row.possession != null) {
            t.statMatches += 1;
            t.possession += asNumber(row.possession);
            t.shots += asNumber(row.shots);
            t.shotsOnTarget += asNumber(row.shots_on_target);
            t.corners += asNumber(row.corners);
            t.fouls += asNumber(row.fouls);
            t.yellowCards += asNumber(row.yellow_cards);
            t.redCards += asNumber(row.red_cards);
            t.passes += asNumber(row.passes);
            t.accuratePasses += asNumber(row.accurate_passes);
        }
    }
    return totals;
}

export type MetricKey =
    | "ppm" | "goalsFor" | "goalsAgainst" | "goalDiff" | "possession" | "shots" | "shotsOnTarget"
    | "shotAccuracy" | "conversion" | "passes" | "passAccuracy" | "corners" | "fouls" | "cards";

export interface Metric {
    key: MetricKey;
    label: string;
    decimals: number;
    higherIsBetter: boolean;
    value: (t: TeamTotals) => number;
}

const perMatch = (value: number, matches: number) => (matches > 0 ? value / matches : 0);
const percent = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

export const METRICS: Metric[] = [
    { key: "ppm", label: "Points per match", decimals: 2, higherIsBetter: true, value: (t) => perMatch(t.points, t.matches) },
    { key: "goalsFor", label: "Goals scored per match", decimals: 2, higherIsBetter: true, value: (t) => perMatch(t.goalsFor, t.matches) },
    { key: "goalsAgainst", label: "Goals conceded per match", decimals: 2, higherIsBetter: false, value: (t) => perMatch(t.goalsAgainst, t.matches) },
    { key: "goalDiff", label: "Goal difference per match", decimals: 2, higherIsBetter: true, value: (t) => perMatch(t.goalsFor - t.goalsAgainst, t.matches) },
    { key: "possession", label: "Possession %", decimals: 1, higherIsBetter: true, value: (t) => perMatch(t.possession, t.statMatches) },
    { key: "shots", label: "Shots per match", decimals: 1, higherIsBetter: true, value: (t) => perMatch(t.shots, t.statMatches) },
    { key: "shotsOnTarget", label: "Shots on target per match", decimals: 1, higherIsBetter: true, value: (t) => perMatch(t.shotsOnTarget, t.statMatches) },
    { key: "shotAccuracy", label: "Shot accuracy %", decimals: 1, higherIsBetter: true, value: (t) => percent(t.shotsOnTarget, t.shots) },
    { key: "conversion", label: "Shot conversion %", decimals: 1, higherIsBetter: true, value: (t) => percent(t.goalsFor, t.shots) },
    { key: "passes", label: "Passes per match", decimals: 0, higherIsBetter: true, value: (t) => perMatch(t.passes, t.statMatches) },
    { key: "passAccuracy", label: "Pass accuracy %", decimals: 1, higherIsBetter: true, value: (t) => percent(t.accuratePasses, t.passes) },
    { key: "corners", label: "Corners per match", decimals: 1, higherIsBetter: true, value: (t) => perMatch(t.corners, t.statMatches) },
    { key: "fouls", label: "Fouls per match", decimals: 1, higherIsBetter: false, value: (t) => perMatch(t.fouls, t.statMatches) },
    { key: "cards", label: "Cards per match", decimals: 2, higherIsBetter: false, value: (t) => perMatch(t.yellowCards + t.redCards, t.statMatches) },
];

export function metric(key: MetricKey): Metric {
    return METRICS.find((m) => m.key === key)!;
}

// Ready-made questions for the scatter chart.
export const PRESETS: { label: string; x: MetricKey; y: MetricKey }[] = [
    { label: "Possession vs shots", x: "possession", y: "shots" },
    { label: "Attack vs defence", x: "goalsFor", y: "goalsAgainst" },
    { label: "Shots vs conversion", x: "shots", y: "conversion" },
    { label: "Passing volume vs accuracy", x: "passes", y: "passAccuracy" },
    { label: "Possession vs points", x: "possession", y: "ppm" },
    { label: "Discipline", x: "fouls", y: "cards" },
];
