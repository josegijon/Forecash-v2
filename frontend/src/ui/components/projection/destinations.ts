import { parseISODate, projectBalanceSeries, type CashflowItem } from "@core";

/**
 * Fixed destinations, in months from now. No 6 months: Planificación's
 * board already shows that. Nothing past 5 years: with fixed items the
 * projection stops being credible.
 */
export const HORIZONS = [12, 24, 36, 60] as const;

/** How far ahead to look for the month the capital goal is reached. */
export const GOAL_LOOKAHEAD = 120;

/** A destination: a fixed horizon, or the month the capital goal is reached. */
export type Stop = { kind: "months" | "goal"; months: number };

/** Months from now to the last dated event in the plan: a one-off, an end date, a future start. */
const monthsToLastEvent = (items: CashflowItem[], year: number, month: number) => {
    const from = year * 12 + month;
    let last = 0;
    for (const item of items) {
        for (const iso of [item.startDate, item.endDate]) {
            if (!iso) continue;
            const d = parseISODate(iso);
            last = Math.max(last, d.year * 12 + d.month - from);
        }
    }
    return last;
};

interface ResolveArgs {
    items: CashflowItem[];
    initialBalance: number;
    capitalGoal: number;
    referenceYear: number;
    referenceMonth: number;
    /** The visitor's last pick, if any; falls back to the default when it no longer applies. */
    requested: Stop | null;
}

/**
 * The destinations on offer for a plan and the one in use, plus the plan's
 * balance series far enough ahead to find the goal. Shared by Proyección
 * and Simulaciones, so both pages travel to the same month.
 */
export const resolveDestination = ({ items, initialBalance, capitalGoal, referenceYear, referenceMonth, requested }: ResolveArgs) => {
    const series = projectBalanceSeries({ items, initialBalance, referenceYear, referenceMonth, horizonMonths: GOAL_LOOKAHEAD });

    const alreadyThere = capitalGoal > 0 && initialBalance >= capitalGoal;
    const goalIndex = capitalGoal > 0 && !alreadyThere ? series.findIndex((p) => p.balance >= capitalGoal) : -1;

    const stops: Stop[] = HORIZONS.map((months) => ({ kind: "months" as const, months }));
    // The goal is a stop only within the longest horizon: past five years fixed items stop being credible.
    if (goalIndex > 0 && goalIndex <= HORIZONS[HORIZONS.length - 1]) {
        stops.push({ kind: "goal", months: goalIndex });
        // Ties: the goal sits after the fixed horizon of the same length.
        stops.sort((a, b) => a.months - b.months || (a.kind === "goal" ? 1 : -1));
    }

    // Default: the shortest fixed horizon that shows the plan's last dated event.
    const lastEvent = monthsToLastEvent(items, referenceYear, referenceMonth);
    const fallback: Stop = { kind: "months", months: HORIZONS.find((h) => h >= lastEvent) ?? HORIZONS[HORIZONS.length - 1] };
    const find = (want: Stop) => stops.findIndex((s) => s.kind === want.kind && (s.kind === "goal" || s.months === want.months));
    const requestedIndex = requested ? find(requested) : -1;
    const stopIndex = requestedIndex >= 0 ? requestedIndex : find(fallback);

    return { series, stops, stopIndex, stop: stops[stopIndex], goalIndex, alreadyThere };
};
