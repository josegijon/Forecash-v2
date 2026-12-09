import { useMemo } from "react";

import {
    calculateMonthlyExpenses,
    calculateMonthlyIncome,
    isActiveMonth,
    parseISODate,
    projectBalanceSeries,
    type CashflowItem,
} from "@core";

import { useActiveScenario, useCurrencySymbol, useScenarioItems } from "@/store";
import { MONTH_NAMES, MONTH_SHORT, statusFor, type MonthStatus } from "@/ui/components/board/status";

/**
 * Fixed destinations, in months from now. No 6 months: Planificación's
 * board already shows that. Nothing past 5 years: with fixed items the
 * projection stops being credible.
 */
export const HORIZONS = [12, 24, 36, 60] as const;

/** How far ahead to look for the month the capital goal is reached. */
const GOAL_LOOKAHEAD = 120;

/** A destination: a fixed horizon, or the month the capital goal is reached. */
export type Stop = { kind: "months" | "goal"; months: number };

export interface ProjectionRow {
    key: string;
    year: number;
    month: number;
    /** "MAR 27" */
    label: string;
    /** "marzo de 2027" */
    longLabel: string;
    income: number;
    expenses: number;
    margin: number;
    /** Balance at the end of the month. */
    balance: number;
    status: MonthStatus;
    isCurrent: boolean;
    /** The non-monthly item that explains the month (a deposit, a bonus, a yearly bill). */
    note?: { name: string; amount: number; type: CashflowItem["type"] };
}

/** The biggest item that is not monthly and lands this month: what makes the month different. */
const noteFor = (items: CashflowItem[], year: number, month: number, margin: number) => {
    const top = items
        .filter((i) => i.frequency !== "monthly" && isActiveMonth({ item: i, year, month }))
        // In a month that loses money, explain it with an expense.
        .filter((i) => margin >= 0 || i.type === "expense")
        .sort((a, b) => b.amount - a.amount)[0];
    return top ? { name: top.name, amount: top.amount, type: top.type } : undefined;
};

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

/** The shortest fixed horizon that shows the plan's last dated event (at least a year). */
const defaultStop = (lastEvent: number): Stop => ({
    kind: "months",
    months: HORIZONS.find((h) => h >= lastEvent) ?? HORIZONS[HORIZONS.length - 1],
});

/**
 * Everything Proyección reads: the destinations on offer, the chosen one,
 * and one row per month up to it, built on the same core projection as
 * Planificación's board. `requested` is the visitor's last choice, if any;
 * it falls back to the default when it no longer applies.
 */
export const useProjectionModel = (requested: Stop | null) => {
    const scenario = useActiveScenario();
    const items = useScenarioItems(scenario?.id ?? "");
    const currencySymbol = useCurrencySymbol();

    const initialBalance = scenario?.initialBalance ?? 0;
    const cushion = scenario?.cushionBalance ?? 0;
    const capitalGoal = scenario?.capitalGoal ?? 0;

    return useMemo(() => {
        const now = new Date();
        const refYear = now.getFullYear();
        const refMonth = now.getMonth();

        const series = projectBalanceSeries({
            items,
            initialBalance,
            referenceYear: refYear,
            referenceMonth: refMonth,
            horizonMonths: GOAL_LOOKAHEAD,
        });

        // ── Destinations ──
        const alreadyThere = capitalGoal > 0 && initialBalance >= capitalGoal;
        const goalIndex = capitalGoal > 0 && !alreadyThere ? series.findIndex((p) => p.balance >= capitalGoal) : -1;
        const stops: Stop[] = HORIZONS.map((months) => ({ kind: "months" as const, months }));
        if (goalIndex > 0) {
            stops.push({ kind: "goal", months: goalIndex });
            // Ties: the goal sits after the fixed horizon of the same length.
            stops.sort((a, b) => a.months - b.months || (a.kind === "goal" ? 1 : -1));
        }

        const fallback = defaultStop(monthsToLastEvent(items, refYear, refMonth));
        const stopIndex = (() => {
            const want = requested ?? fallback;
            const i = stops.findIndex((s) => s.kind === want.kind && (s.kind === "goal" || s.months === want.months));
            return i >= 0 ? i : stops.findIndex((s) => s.kind === fallback.kind && s.months === fallback.months);
        })();
        const stop = stops[stopIndex];

        // ── Rows up to the destination ──
        const rows: ProjectionRow[] = series.slice(0, stop.months + 1).map((p, i) => {
            const income = calculateMonthlyIncome({ items, year: p.year, month: p.month });
            const expenses = calculateMonthlyExpenses({ items, year: p.year, month: p.month });
            const margin = income - expenses;
            return {
                key: `${p.year}-${p.month}`,
                year: p.year,
                month: p.month,
                label: `${MONTH_SHORT[p.month]} ${String(p.year).slice(2)}`,
                longLabel: `${MONTH_NAMES[p.month]} de ${p.year}`,
                income,
                expenses,
                margin,
                balance: p.balance,
                status: statusFor(p.balance, cushion),
                isCurrent: i === 0,
                note: noteFor(items, p.year, p.month, margin),
            };
        });

        const destination = rows[rows.length - 1];
        const lowest = rows.reduce((low, r) => (r.balance < low.balance ? r : low), rows[0]);
        const reachedAt = goalIndex > 0 && goalIndex <= stop.months ? rows[goalIndex] : undefined;
        const goalRow = goalIndex > 0 ? series[goalIndex] : undefined;

        const goal = capitalGoal > 0
            ? {
                amount: capitalGoal,
                alreadyThere,
                reachedAt,
                /** When it is reached beyond the destination, still say when. */
                reachedLater: !reachedAt && goalRow ? `${MONTH_NAMES[goalRow.month]} de ${goalRow.year}` : undefined,
                shortBy: Math.max(0, capitalGoal - destination.balance),
            }
            : null;

        return {
            scenarioId: scenario?.id ?? "",
            currencySymbol,
            initialBalance,
            balanceDate: scenario?.balanceDate,
            cushion,
            isEmpty: items.length === 0,
            stops,
            stopIndex,
            stop,
            rows,
            destination,
            lowest,
            goal,
        };
    }, [items, initialBalance, cushion, capitalGoal, requested, currencySymbol, scenario?.id, scenario?.balanceDate]);
};

export type ProjectionModel = ReturnType<typeof useProjectionModel>;
