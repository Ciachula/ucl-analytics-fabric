// Qualification zones of the Champions League league phase (36 teams, 8 matchdays):
//   1-8   -> straight to the Round of 16
//   9-16  -> knockout play-off, seeded (second leg at home)
//   17-24 -> knockout play-off, unseeded
//   25-36 -> eliminated

export type ZoneKey = "r16" | "seeded" | "unseeded" | "out";

export interface Zone {
    key: ZoneKey;
    label: string;
    description: string;
    from: number;
    to: number;
    color: string;
}

export const ZONES: Zone[] = [
    { key: "r16", label: "Round of 16", description: "Qualify directly for the Round of 16", from: 1, to: 8, color: "#16a34a" },
    { key: "seeded", label: "Play-off (seeded)", description: "Knockout play-off, second leg at home", from: 9, to: 16, color: "#2563eb" },
    { key: "unseeded", label: "Play-off (unseeded)", description: "Knockout play-off against a seeded team", from: 17, to: 24, color: "#d97706" },
    { key: "out", label: "Eliminated", description: "Out of European competition", from: 25, to: 36, color: "#dc2626" },
];

export const LEAGUE_PHASE_MATCHDAYS = 8;

export function zoneOf(position: number): Zone {
    return ZONES.find((zone) => position >= zone.from && position <= zone.to) ?? ZONES[ZONES.length - 1];
}

// The last position of a zone (8, 16, 24) gets a dividing line in the table.
export function isZoneBoundary(position: number): boolean {
    return ZONES.some((zone) => zone.to === position) && position < ZONES[ZONES.length - 1].to;
}
