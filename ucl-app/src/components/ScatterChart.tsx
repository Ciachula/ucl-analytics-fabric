// A simple scatter chart drawn with SVG: every point is a team logo.
// x and y values are converted to pixels with a linear scale between the min and max of the data.
// Dashed lines show the average of all points, which splits the chart into four quadrants.

export interface ScatterPoint {
    id: string;
    label: string;
    logo: string;
    x: number;
    y: number;
    color?: string; // optional ring around the logo (e.g. the qualification zone)
}

const WIDTH = 720;
const HEIGHT = 440;
const PADDING = 56;

export function ScatterChart({ points, xLabel, yLabel, xDecimals = 1, yDecimals = 1, onSelect }: {
    points: ScatterPoint[];
    xLabel: string;
    yLabel: string;
    xDecimals?: number;
    yDecimals?: number;
    onSelect?: (id: string) => void;
}) {
    if (points.length === 0) return <p className="text-muted-foreground">No data for the selected filters.</p>;

    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    // A little space around the data, so logos at the edges are not cut off.
    const pad = (min: number, max: number) => {
        const extra = (max - min || 1) * 0.06;
        return [min - extra, max + extra];
    };
    const [xMin, xMax] = pad(Math.min(...xs), Math.max(...xs));
    const [yMin, yMax] = pad(Math.min(...ys), Math.max(...ys));
    const xAvg = xs.reduce((a, b) => a + b, 0) / xs.length;
    const yAvg = ys.reduce((a, b) => a + b, 0) / ys.length;

    // Linear scale: value -> pixel. The y axis is flipped because SVG y grows downwards.
    const toX = (value: number) => PADDING + ((value - xMin) / (xMax - xMin || 1)) * (WIDTH - 2 * PADDING);
    const toY = (value: number) => HEIGHT - PADDING - ((value - yMin) / (yMax - yMin || 1)) * (HEIGHT - 2 * PADDING);
    const ticks = (min: number, max: number) => [0, 0.25, 0.5, 0.75, 1].map((t) => min + t * (max - min));

    return (
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label={`${yLabel} vs ${xLabel}`}>
            {/* Grid and tick values */}
            {ticks(xMin, xMax).map((v) => (
                <g key={`x${v}`}>
                    <line x1={toX(v)} y1={PADDING} x2={toX(v)} y2={HEIGHT - PADDING} stroke="currentColor" opacity={0.08} />
                    <text x={toX(v)} y={HEIGHT - PADDING + 16} textAnchor="middle" fontSize={11} fill="currentColor" opacity={0.6}>{v.toFixed(xDecimals)}</text>
                </g>
            ))}
            {ticks(yMin, yMax).map((v) => (
                <g key={`y${v}`}>
                    <line x1={PADDING} y1={toY(v)} x2={WIDTH - PADDING} y2={toY(v)} stroke="currentColor" opacity={0.08} />
                    <text x={PADDING - 8} y={toY(v) + 4} textAnchor="end" fontSize={11} fill="currentColor" opacity={0.6}>{v.toFixed(yDecimals)}</text>
                </g>
            ))}

            {/* League averages */}
            <line x1={toX(xAvg)} y1={PADDING} x2={toX(xAvg)} y2={HEIGHT - PADDING} stroke="currentColor" strokeDasharray="4 4" opacity={0.45} />
            <line x1={PADDING} y1={toY(yAvg)} x2={WIDTH - PADDING} y2={toY(yAvg)} stroke="currentColor" strokeDasharray="4 4" opacity={0.45} />
            <text x={toX(xAvg) + 4} y={PADDING - 6} fontSize={11} fill="currentColor" opacity={0.6}>avg {xAvg.toFixed(xDecimals)}</text>
            <text x={WIDTH - PADDING} y={toY(yAvg) - 6} textAnchor="end" fontSize={11} fill="currentColor" opacity={0.6}>avg {yAvg.toFixed(yDecimals)}</text>

            {/* Axis labels */}
            <text x={WIDTH / 2} y={HEIGHT - 12} textAnchor="middle" fontSize={13} fill="currentColor">{xLabel}</text>
            <text x={16} y={HEIGHT / 2} textAnchor="middle" fontSize={13} fill="currentColor" transform={`rotate(-90 16 ${HEIGHT / 2})`}>{yLabel}</text>

            {/* One logo per team; the <title> shows the details on hover */}
            {points.map((p) => (
                <g
                    key={p.id}
                    onClick={onSelect ? () => onSelect(p.id) : undefined}
                    style={onSelect ? { cursor: "pointer" } : undefined}
                >
                    <title>{`${p.label}: ${xLabel} ${p.x.toFixed(xDecimals)}, ${yLabel} ${p.y.toFixed(yDecimals)}`}</title>
                    {p.color && <circle cx={toX(p.x)} cy={toY(p.y)} r={15} fill="none" stroke={p.color} strokeWidth={2.5} />}
                    <image href={p.logo} x={toX(p.x) - 11} y={toY(p.y) - 11} width={22} height={22} />
                </g>
            ))}
        </svg>
    );
}
