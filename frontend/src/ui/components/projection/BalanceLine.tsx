import { useEffect, useMemo, useRef, useState } from "react";
import {
    CartesianGrid,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { money, signedMoney } from "@/ui/components/planning/money";
import { useXAxisInterval } from "@/ui/hooks/useXAxisInterval";
import { AXIS_TICK_X, AXIS_TICK_Y, kFormat, roundScale } from "./chartScale";
import { CushionSwatch } from "./CushionSwatch";
import type { ProjectionModel, ProjectionRow } from "./useProjectionModel";

/** How many dips get a written cause on the line. More would crowd it. */
const MAX_ANNOTATIONS = 3;
/** A goal far above the line would flatten it: only draw it when it is within reach of the scale. */
const GOAL_SCALE_LIMIT = 1.6;
/** Width of the y axis and right margin, in px: the plot's edges. */
const Y_AXIS_WIDTH = 44;
const RIGHT_MARGIN = 24;
/** A dip this close to the bottom of the plot gets its label above, clear of the axis. */
const LOW_BAND = 0.2;
/** Rough width of one 12px semibold character, to keep a label inside the plot. */
const CHAR_WIDTH = 6.4;

interface Point {
    label: string;
    balance: number;
    row?: ProjectionRow;
    annotation?: string;
}

interface ChartTooltipProps {
    active?: boolean;
    payload?: ReadonlyArray<{ payload?: unknown }>;
    currencySymbol: string;
}

const ChartTooltip = ({ active, payload, currencySymbol }: ChartTooltipProps) => {
    const point = active ? (payload?.[0]?.payload as Point | undefined) : undefined;
    if (!point) return null;
    return (
        <div className="rounded-[3px] bg-board px-3 py-2 text-board-glyph shadow-[0_8px_24px_-8px_rgb(22_22_22/0.35)]">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-board-muted">
                {point.row ? point.row.longLabel : "Hoy"}
            </p>
            <p className="font-display text-xl font-semibold">{money(point.balance, currencySymbol, 0)}</p>
            {point.row && (
                <p className="text-xs text-board-muted">Margen del mes: {signedMoney(point.row.margin, currencySymbol, 0)}</p>
            )}
            {point.row?.note && (
                <p className="text-xs text-board-muted">
                    {point.row.note.name} {signedMoney(point.row.note.type === "expense" ? -point.row.note.amount : point.row.note.amount, currencySymbol, 0)}
                </p>
            )}
        </div>
    );
};

interface BalanceLineProps {
    model: ProjectionModel;
}

/**
 * The balance month by month as one honest line (no smoothing), with the
 * cushion, zero and the capital goal as reference lines. The biggest dips
 * carry their cause, so the line explains itself.
 */
export const BalanceLine = ({ model }: BalanceLineProps) => {
    const { rows, initialBalance, cushion, goal, currencySymbol } = model;
    const interval = useXAxisInterval(model.stop.months);

    // The plot's width, so a dip's label can stay inside it at any size.
    const boxRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(box);
        return () => observer.disconnect();
    }, []);

    const { points, domain, ticks, showGoal } = useMemo(() => {
        // The deepest dips first; skip one that would sit on top of a label already placed.
        const minGap = Math.max(2, Math.round(rows.length / 7));
        const placed: number[] = [];
        rows
            .map((r, i) => ({ r, i }))
            .filter(({ r }) => r.margin < 0 && r.note?.type === "expense")
            .sort((a, b) => a.r.margin - b.r.margin)
            .forEach(({ i }) => {
                if (placed.length < MAX_ANNOTATIONS && placed.every((p) => Math.abs(p - i) >= minGap)) placed.push(i);
            });
        const dipKeys = new Set(placed.map((i) => rows[i].key));

        const pts: Point[] = [
            { label: "HOY", balance: initialBalance },
            ...rows.map((r) => ({
                label: r.label,
                balance: r.balance,
                row: r,
                annotation: dipKeys.has(r.key) && r.note
                    ? `${r.note.name} −${money(r.note.amount, currencySymbol, 0)}`
                    : undefined,
            })),
        ];

        const balances = pts.map((p) => p.balance);
        const max = Math.max(...balances);
        const min = Math.min(...balances);
        const goalFits = !!goal && goal.amount <= Math.max(max, 1) * GOAL_SCALE_LIMIT;
        const top = Math.max(max, cushion, goalFits && goal ? goal.amount : 0);
        const bottom = Math.min(0, min);
        return { points: pts, ...roundScale(bottom, top), showGoal: goalFits };
    }, [rows, initialBalance, cushion, goal, currencySymbol]);


    return (
        <section aria-labelledby="balance-line-title" className="rounded-md bg-hall-50 px-5 pt-5 pb-3 md:px-7 md:pt-6">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <h2 id="balance-line-title" className="font-display text-2xl font-bold uppercase tracking-[0.04em]">
                    Tu saldo, mes a mes
                </h2>
                <ul aria-label="Leyenda" className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-hall-700">
                    <li className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-5 bg-board" />Saldo a fin de mes</li>
                    {cushion > 0 && (
                        <li className="flex items-center gap-2"><CushionSwatch />Colchón</li>
                    )}
                    {goal && (
                        <li className="flex items-center gap-2">
                            <span aria-hidden className="w-5 border-t-2 border-dashed border-on-time" />
                            Objetivo{!showGoal && ` (${money(goal.amount, currencySymbol, 0)}, fuera de escala)`}
                        </li>
                    )}
                </ul>
            </div>

            <div ref={boxRef} className="h-[320px] md:h-[360px]" role="img" aria-label={`Gráfica del saldo desde hoy hasta ${model.destination.longLabel}. El detalle está en la tabla de abajo.`}>
                <ResponsiveContainer width="100%" height="100%">
                    {/* No keyboard layer: the board below carries every month, and a focusable chart inside an image confuses screen readers. */}
                    <LineChart data={points} margin={{ top: 28, right: RIGHT_MARGIN, bottom: 4, left: 0 }} accessibilityLayer={false}>
                        <CartesianGrid vertical={false} stroke="var(--color-hall-300)" strokeDasharray="0" />
                        <XAxis
                            dataKey="label"
                            interval={interval}
                            tickLine={false}
                            axisLine={{ stroke: "var(--color-hall-300)" }}
                            tick={AXIS_TICK_X}
                        />
                        <YAxis
                            domain={domain}
                            ticks={ticks}
                            tickFormatter={kFormat}
                            width={Y_AXIS_WIDTH}
                            tickLine={false}
                            axisLine={false}
                            tick={AXIS_TICK_Y}
                        />
                        <ReferenceLine y={0} stroke="var(--color-destructive)" strokeWidth={1.5} />
                        {cushion > 0 && <ReferenceLine y={cushion} stroke="var(--color-hall-700)" strokeWidth={1} />}
                        {cushion > 0 && (
                            <ReferenceLine
                                y={cushion}
                                stroke="var(--color-signal)"
                                strokeWidth={2.5}
                                strokeDasharray="6 4"
                                label={{ value: `Colchón ${money(cushion, currencySymbol, 0)}`, position: "insideBottomRight", fill: "var(--color-hall-700)", fontSize: 12 }}
                            />
                        )}
                        {goal && showGoal && (
                            <ReferenceLine
                                y={goal.amount}
                                stroke="var(--color-on-time)"
                                strokeWidth={2}
                                strokeDasharray="6 4"
                                label={{ value: `Objetivo ${money(goal.amount, currencySymbol, 0)}`, position: "insideTopRight", fill: "var(--color-on-time)", fontSize: 12 }}
                            />
                        )}
                        <Tooltip
                            content={<ChartTooltip currencySymbol={currencySymbol} />}
                            cursor={{ stroke: "var(--color-hall-500)", strokeWidth: 1 }}
                            isAnimationActive={false}
                        />
                        <Line
                            type="linear"
                            dataKey="balance"
                            stroke="var(--color-board)"
                            strokeWidth={2.5}
                            isAnimationActive={false}
                            activeDot={{ r: 5, fill: "var(--color-board)", stroke: "var(--color-hall-50)", strokeWidth: 2 }}
                            dot={(props: { cx?: number; cy?: number; index?: number; payload?: Point }) => {
                                const { cx = 0, cy = 0, index = 0, payload } = props;
                                const key = `dot-${index}`;
                                if (!payload?.annotation) return <g key={key} />;
                                const status = payload.row?.status;
                                const fill = status === "no-funds" ? "var(--color-destructive)" : status === "below-cushion" ? "var(--color-signal)" : "var(--color-board)";
                                // Keep the label inside the plot near the edges.
                                const half = (payload.annotation.length * CHAR_WIDTH) / 2;
                                const anchor = cx - half < Y_AXIS_WIDTH ? "start" : width && cx + half > width - RIGHT_MARGIN ? "end" : "middle";
                                // Near the bottom of the plot the label goes above the dot, clear of the axis labels.
                                const [lo, hi] = domain;
                                const nearBottom = (payload.balance - lo) / (hi - lo || 1) < LOW_BAND;
                                return (
                                    <g key={key}>
                                        <circle cx={cx} cy={cy} r={5} fill={fill} stroke="var(--color-board)" strokeWidth={1.5} />
                                        <text
                                            x={cx}
                                            y={nearBottom ? cy - 12 : cy + 22}
                                            textAnchor={anchor}
                                            fontSize={12}
                                            fontWeight={600}
                                            fill="var(--color-board)"
                                            paintOrder="stroke"
                                            stroke="var(--color-hall-50)"
                                            strokeWidth={4}
                                        >
                                            {payload.annotation}
                                        </text>
                                    </g>
                                );
                            }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </section>
    );
};
