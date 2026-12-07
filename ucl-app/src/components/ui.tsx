// Small building blocks shared by all views.
import type { ReactNode } from "react";

// A card with a title. Shows "Loading..." or an error instead of the content when needed.
export function Section({ title, subtitle, actions, isLoading, error, className = "mb-6", children }: {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
    isLoading?: boolean;
    error?: Error;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section className={`min-w-0 rounded-xl border border-border bg-card p-4 ${className}`}>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-visual-title font-semibold">{title}</h2>
                    {subtitle && <p className="text-200 text-muted-foreground">{subtitle}</p>}
                </div>
                {actions}
            </div>
            {isLoading && <p className="text-muted-foreground">Loading...</p>}
            {error && <p className="text-destructive">Could not load data: {error.message}</p>}
            {!isLoading && !error && children}
        </section>
    );
}

// A big number with a label - used in the KPI rows.
export function Kpi({ label, value, detail, color }: { label: string; value: ReactNode; detail?: ReactNode; color?: string }) {
    return (
        <div className="min-w-0 rounded-xl border border-border bg-card p-4" style={color ? { borderTop: `3px solid ${color}` } : undefined}>
            <div className="text-200 text-muted-foreground">{label}</div>
            <div className="truncate text-600 font-semibold text-emphasis-foreground">{value}</div>
            {detail && <div className="truncate text-200 text-muted-foreground">{detail}</div>}
        </div>
    );
}

export function KpiRow({ children }: { children: ReactNode }) {
    return <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">{children}</div>;
}

export function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`rounded-lg px-4 py-2 text-300 font-semibold ${active ? "bg-brand text-on-brand" : "border border-border bg-card hover:bg-hover"}`}
        >
            {children}
        </button>
    );
}

// A small toggle button for filters (matchday, venue, position...).
export function Chip({ active, onClick, disabled, children }: { active: boolean; onClick: () => void; disabled?: boolean; children: ReactNode }) {
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            className={`rounded-full px-3 py-1 text-200 font-semibold disabled:opacity-40 ${active ? "bg-brand text-on-brand" : "border border-border bg-card enabled:hover:bg-hover"}`}
        >
            {children}
        </button>
    );
}

// The panel that holds the filters of a view.
export function FilterBar({ children }: { children: ReactNode }) {
    return <div className="mb-6 flex flex-wrap items-end gap-x-6 gap-y-3 rounded-xl border border-border bg-card p-4">{children}</div>;
}

export function Filter({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <span className="text-200 text-muted-foreground">{label}</span>
            <div className="flex flex-wrap gap-1">{children}</div>
        </div>
    );
}

export function Select({ label, value, onChange, options }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
}) {
    return (
        <label className="flex flex-col gap-1 text-200 text-muted-foreground">
            {label}
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="rounded-lg border border-border bg-card px-3 py-1.5 text-300 text-foreground"
            >
                {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
        </label>
    );
}

// Team logo + name. If onClick is given, the name becomes a link-style button.
export function TeamName({ name, logo, onClick }: { name: string; logo?: string; onClick?: () => void }) {
    const content = (
        <span className="inline-flex items-center gap-2">
            {logo ? <img src={logo} alt="" className="h-5 w-5" /> : null}
            {name}
        </span>
    );
    return onClick ? (
        <button type="button" onClick={onClick} className="text-left hover:underline">{content}</button>
    ) : content;
}

// Coloured W / D / L badge.
export function ResultBadge({ result }: { result: string }) {
    const colors: Record<string, string> = { W: "bg-green-600", D: "bg-gray-500", L: "bg-red-600" };
    return (
        <span className={`inline-flex h-6 w-6 items-center justify-center rounded text-200 font-bold text-white ${colors[result] ?? "bg-gray-400"}`}>
            {result}
        </span>
    );
}

// Horizontal bars: one row per item, bar length relative to the largest value.
export function BarList({ items, decimals = 0, color }: {
    items: { id: string; label: ReactNode; value: number }[];
    decimals?: number;
    color?: string;
}) {
    const max = Math.max(...items.map((item) => Math.abs(item.value)), 0);
    if (items.length === 0) return <p className="text-muted-foreground">No data for the selected filters.</p>;
    return (
        <ul className="space-y-2 text-300">
            {items.map((item) => (
                <li key={item.id}>
                    <div className="mb-0.5 flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate">{item.label}</span>
                        <span className="font-semibold">{item.value.toFixed(decimals)}</span>
                    </div>
                    <div className="h-1.5 rounded bg-muted">
                        <div
                            className={`h-1.5 rounded ${color ? "" : "bg-brand"}`}
                            style={{ width: `${max > 0 ? (Math.abs(item.value) / max) * 100 : 0}%`, background: color }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}

export function BackButton({ onClick }: { onClick: () => void }) {
    return (
        <button type="button" onClick={onClick} className="mb-4 text-300 text-brand-foreground hover:underline">
            ← Back
        </button>
    );
}
