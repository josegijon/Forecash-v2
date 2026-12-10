import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { money, signedMoney } from "@/ui/components/planning/money";
import { AXIS_TICK_X, AXIS_TICK_Y, kFormat, roundScale } from "@/ui/components/projection/chartScale";
import { useXAxisInterval } from "@/ui/hooks/useXAxisInterval";
import type { ComparePoint, SimulationModel } from "./useSimulationModel";

interface TipProps {
    active?: boolean;
    payload?: ReadonlyArray<{ payload?: unknown }>;
    currencySymbol: string;
}

const Tip = ({ active, payload, currencySymbol }: TipProps) => {
    const p = active ? (payload?.[0]?.payload as ComparePoint | undefined) : undefined;
    if (!p) return null;
    return (
        <div className="rounded-[3px] bg-board px-3 py-2 text-board-glyph shadow-[0_8px_24px_-8px_rgb(22_22_22/0.35)]">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-board-muted">{p.longLabel ?? "Hoy"}</p>
            <p className="text-sm text-board-muted">Tu plan: {money(p.base, currencySymbol, 0)}</p>
            <p className="font-display text-xl font-semibold">Con cambios: {money(p.sim, currencySymbol, 0)}</p>
            {p.sim !== p.base && <p className="text-xs text-board-muted">Diferencia: {signedMoney(p.sim - p.base, currencySymbol, 0)}</p>}
        </div>
    );
};

const Label = ({ children }: { children: React.ReactNode }) => (
    <span className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700">{children}</span>
);

/** "7 meses antes", "1 mes después". */
const shift = (months: number) => {
    const n = Math.abs(months);
    return `${n} ${n === 1 ? "mes" : "meses"} ${months < 0 ? "antes" : "después"}`;
};

/**
 * The plan and the plan with changes as two lines, and what the changes do
 * to the lowest point and to the capital goal.
 */
export const CompareLine = ({ model }: { model: SimulationModel }) => {
    const { points, cushion, currencySymbol, hasChanges, lowest, goal, stop, destinationLabel } = model;
    const interval = useXAxisInterval(stop.months);

    const scale = useMemo(() => {
        const values = points.flatMap((p) => [p.base, p.sim]);
        return roundScale(Math.min(0, ...values), Math.max(cushion, ...values));
    }, [points, cushion]);

    const goalShift = goal && goal.base.index > 0 && goal.sim.index > 0 ? goal.sim.index - goal.base.index : 0;

    return (
        <section aria-labelledby="compare-title" className="flex flex-col rounded-md bg-hall-50 px-5 pt-5 pb-4 md:px-7 md:pt-6">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <h2 id="compare-title" className="font-display text-2xl font-bold uppercase tracking-[0.04em]">Tu plan y con cambios</h2>
                <ul aria-label="Leyenda" className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-hall-700">
                    <li className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-5 bg-hall-500" />Tu plan</li>
                    {hasChanges && <li className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-5 bg-board" />Con cambios</li>}
                    {cushion > 0 && <li className="flex items-center gap-2"><span aria-hidden className="w-5 border-t-2 border-dashed border-signal" />Colchón</li>}
                </ul>
            </div>

            <div className="h-[300px] md:h-[340px]" role="img" aria-label={`Saldo de tu plan${hasChanges ? " y con cambios" : ""} desde hoy hasta ${destinationLabel}.`}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={points} margin={{ top: 12, right: 24, bottom: 4, left: 0 }}>
                        <CartesianGrid vertical={false} stroke="var(--color-hall-300)" />
                        <XAxis dataKey="label" interval={interval} tickLine={false} axisLine={{ stroke: "var(--color-hall-300)" }} tick={AXIS_TICK_X} />
                        <YAxis domain={scale.domain} ticks={scale.ticks} tickFormatter={kFormat} width={44} tickLine={false} axisLine={false} tick={AXIS_TICK_Y} />
                        <ReferenceLine y={0} stroke="var(--color-destructive)" strokeWidth={1.5} />
                        {cushion > 0 && <ReferenceLine y={cushion} stroke="var(--color-signal)" strokeWidth={2} strokeDasharray="6 4" />}
                        <Tooltip content={<Tip currencySymbol={currencySymbol} />} cursor={{ stroke: "var(--color-hall-500)", strokeWidth: 1 }} isAnimationActive={false} />
                        <Line type="linear" dataKey="base" stroke="var(--color-hall-500)" strokeWidth={2} dot={false} isAnimationActive={false} activeDot={{ r: 4, fill: "var(--color-hall-500)" }} />
                        {hasChanges && (
                            <Line type="linear" dataKey="sim" stroke="var(--color-board)" strokeWidth={2.5} dot={false} isAnimationActive={false} activeDot={{ r: 5, fill: "var(--color-board)", stroke: "var(--color-hall-50)", strokeWidth: 2 }} />
                        )}
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {hasChanges && (
                <dl className="mt-4 grid gap-4 border-t border-hall-300 pt-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                        <dt><Label>Punto más bajo</Label></dt>
                        <dd className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <span className="font-display text-[20px] font-semibold text-hall-700">{money(lowest.base.balance, currencySymbol, 0)}</span>
                            <span aria-label="pasa a" className="text-hall-500">→</span>
                            <span className="font-display text-[24px] font-semibold">{money(lowest.sim.balance, currencySymbol, 0)}</span>
                            {lowest.sim.status !== "on-time" && <StatusPlate status={lowest.sim.status} />}
                        </dd>
                        <dd className="text-sm text-hall-700">
                            {lowest.base.status === "no-funds" && lowest.sim.status !== "no-funds"
                                ? "Ya no te quedas sin fondos."
                                : lowest.base.status !== "no-funds" && lowest.sim.status === "no-funds"
                                    ? `Te quedarías sin fondos en ${lowest.sim.longLabel}.`
                                    : `a final de ${lowest.sim.longLabel}`}
                        </dd>
                    </div>

                    {goal && (
                        <div className="flex flex-col gap-1">
                            <dt><Label>Objetivo de {money(goal.amount, currencySymbol, 0)}</Label></dt>
                            <dd className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <span className="text-[15px] text-hall-700">{goal.base.label}</span>
                                <span aria-label="pasa a" className="text-hall-500">→</span>
                                <span className="font-semibold">{goal.sim.label}</span>
                            </dd>
                            {goalShift !== 0 && (
                                <dd className={goalShift < 0 ? "text-sm font-semibold text-on-time" : "text-sm font-semibold text-destructive"}>
                                    {shift(goalShift)}
                                </dd>
                            )}
                        </div>
                    )}
                </dl>
            )}
        </section>
    );
};
