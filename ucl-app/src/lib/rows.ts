import type { SemanticModelQueryResult } from "@microsoft/rayfin-connector-fabric-semanticmodel";

export type Row = Record<string, unknown>;

// The connector returns columns (e.g. "[points]" or "dim_player[player_name]")
// and rows as arrays. This turns them into simple objects: { points: 13, player_name: "..." }.
export function toRows(result: SemanticModelQueryResult | undefined): Row[] {
    if (!result || result.status !== "success") return [];

    const names = result.table.columns.map((column) =>
        column.name.replace(/^.*\[/, "").replace(/\]$/, ""),
    );

    return result.table.rows.map((values) => {
        const row: Row = {};
        names.forEach((name, index) => {
            const value = values[index];
            row[name] = typeof value === "bigint" ? Number(value) : value;
        });
        return row;
    });
}

// Small helpers for displaying values.
export const asNumber = (value: unknown): number => (typeof value === "number" ? value : Number(value ?? 0));

export const asText = (value: unknown): string => (value == null ? "" : String(value));

// Date as a number (milliseconds), handy for sorting by date.
export function asTime(value: unknown): number {
    if (value == null) return 0;
    const date = value instanceof Date ? value : new Date(value as string | number);
    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

export function asDate(value: unknown): string {
    if (value == null) return "";
    const date = value instanceof Date ? value : new Date(value as string | number);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("en-GB");
}
