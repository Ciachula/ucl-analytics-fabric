import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { toRows, type Row } from "@/lib/rows";

// Name of the connector added with `npx rayfin connector add` (see rayfin/rayfin.yml).
export const CONNECTION = "ucl";

// Runs one DAX query and returns the result as simple objects.
// Every view uses this hook, so the query logic lives in one place.
export function useRows(query: string): { rows: Row[]; isLoading: boolean; error?: Error } {
    const { data, isLoading, error } = useSemanticModelQuery({ connection: CONNECTION, query });
    return { rows: toRows(data), isLoading, error };
}
