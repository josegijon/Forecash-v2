import { useMemo } from "react";

import { calculateMonthlyExpenses, calculateMonthlyIncome, isActiveMonth, type CashflowItem } from "@core";

import { useActiveScenario, useCurrencySymbol, useScenarioItems } from "@/store";
import { MONTH_NAMES, MONTH_SHORT, statusFor, type MonthStatus } from "@/ui/components/board/status";
import { resolveDestination, type Stop } from "./destinations";

export { HORIZONS, type Stop } from "./destinations";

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

        const { series, stops, stopIndex, stop, goalIndex, alreadyThere } = resolveDestination({
            items,
            initialBalance,
            capitalGoal,
            referenceYear: refYear,
            referenceMonth: refMonth,
            requested,
        });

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

        // ── Crossings: the first month under a line, the month back over it, and a later dip ──
        const crossing = (under: (r: ProjectionRow) => boolean) => {
            const start = rows.findIndex(under);
            if (start < 0) return undefined;
            const backIndex = rows.findIndex((r, i) => i > start && !under(r));
            const back = backIndex > 0 ? rows[backIndex] : undefined;
            const again = backIndex > 0 ? rows.find((r, i) => i > backIndex && under(r)) : undefined;
            return { from: rows[start], back, again };
        };
        const noFunds = crossing((r) => r.balance < 0);
        const belowCushion = cushion > 0 ? crossing((r) => r.balance < cushion) : undefined;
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
                /** Whether the balance at the destination still holds the goal: a plan can reach it and fall back. */
                heldAtDestination: destination.balance >= capitalGoal,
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
            noFunds,
            belowCushion,
            goal,
        };
    }, [items, initialBalance, cushion, capitalGoal, requested, currencySymbol, scenario?.id, scenario?.balanceDate]);
};

export type ProjectionModel = ReturnType<typeof useProjectionModel>;
