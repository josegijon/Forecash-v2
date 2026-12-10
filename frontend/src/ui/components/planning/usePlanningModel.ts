import { useMemo } from "react";

import {
    calculateMonthlyExpenses,
    calculateMonthlyIncome,
    isActiveMonth,
    projectBalanceSeries,
    type CashflowItem,
} from "@core";

import {
    useActiveScenario,
    useCategoryStore,
    useCurrencySymbol,
    usePlanningStore,
    useScenarioItems,
    useScenarioStore,
} from "@/store";
import { MONTH_NAMES, MONTH_SHORT, statusFor, type MonthStatus } from "@/ui/components/board/status";
import { categoryColorClass } from "./categoryColors";

export { MONTH_NAMES };
export type { MonthStatus };

export const BOARD_ROWS = 6;
const PREVIEW_HORIZON = 12;
/** How far ahead the browsed month's end balance is projected. */
const BROWSE_HORIZON = 60;

export interface BoardRow {
    key: string;
    label: string;
    longLabel: string;
    balance: number;
    status: MonthStatus;
    isCurrent: boolean;
    /** The largest one-off expense that month, if any: explains a dip. */
    note?: string;
}

/** The lowest month-end balance in the next PREVIEW_HORIZON months. */
export interface LowestPoint {
    balance: number;
    /** "marzo de 2027" */
    monthLabel: string;
    status: MonthStatus;
}

export interface SplitSegment {
    id: string;
    name: string;
    amount: number;
    colorClass: string;
}

const largestOneOffExpense = (items: CashflowItem[], year: number, month: number) =>
    items
        .filter((i) => i.type === "expense" && i.frequency === "once" && isActiveMonth({ item: i, year, month }))
        .sort((a, b) => b.amount - a.amount)[0]?.name;

/**
 * Everything the Planificación screen reads, derived from the stores and
 * the core projection. The month band follows the month being browsed;
 * the departures board always starts at the real current month.
 */
export const usePlanningModel = () => {
    const scenarioId = useScenarioStore((s) => s.activeScenarioId);
    const scenario = useActiveScenario();
    const items = useScenarioItems(scenarioId);
    const categories = useCategoryStore((s) => s.categories);
    const currencySymbol = useCurrencySymbol();
    const activeMonth = usePlanningStore((s) => s.activeMonth);
    const activeYear = usePlanningStore((s) => s.activeYear);

    const initialBalance = scenario?.initialBalance ?? 0;
    const cushion = scenario?.cushionBalance ?? 0;

    return useMemo(() => {
        const now = new Date();
        const refYear = now.getFullYear();
        const refMonth = now.getMonth();

        // ── The month being browsed ──
        const income = calculateMonthlyIncome({ items, year: activeYear, month: activeMonth });
        const expenses = calculateMonthlyExpenses({ items, year: activeYear, month: activeMonth });
        const margin = income - expenses;

        // ── Where each euro goes, by expense category ──
        const byCategory = new Map<string, number>();
        for (const item of items) {
            if (item.type !== "expense" || !isActiveMonth({ item, year: activeYear, month: activeMonth })) continue;
            byCategory.set(item.categoryId, (byCategory.get(item.categoryId) ?? 0) + item.amount);
        }
        const split: SplitSegment[] = [...byCategory.entries()]
            .map(([id, amount]) => ({
                id,
                amount,
                name: categories.find((c) => c.id === id)?.name ?? "Sin categoría",
                colorClass: categoryColorClass(id, categories),
            }))
            .sort((a, b) => b.amount - a.amount);

        // ── Departures board, from today ──
        const series = projectBalanceSeries({
            items,
            initialBalance,
            referenceYear: refYear,
            referenceMonth: refMonth,
            horizonMonths: PREVIEW_HORIZON,
        });

        const rows: BoardRow[] = series.slice(0, BOARD_ROWS).map((p, i) => ({
            key: `${p.year}-${p.month}`,
            label: `${MONTH_SHORT[p.month]} ${String(p.year).slice(2)}`,
            longLabel: `${MONTH_NAMES[p.month]} de ${p.year}`,
            balance: p.balance,
            status: statusFor(p.balance, cushion),
            isCurrent: i === 0,
            note: largestOneOffExpense(items, p.year, p.month),
        }));

        const low = series.reduce((min, p) => (p.balance < min.balance ? p : min), series[0]);
        const lowest: LowestPoint = {
            balance: low.balance,
            monthLabel: `${MONTH_NAMES[low.month]} de ${low.year}`,
            status: statusFor(low.balance, cushion),
        };

        // ── The browsed month's end balance, when it lies ahead ──
        const ahead = (activeYear - refYear) * 12 + (activeMonth - refMonth);
        const isBrowsing = ahead !== 0;
        let browsedBalance: number | undefined;
        if (ahead >= 0 && ahead < BROWSE_HORIZON) {
            browsedBalance = ahead < series.length
                ? series[ahead].balance
                : projectBalanceSeries({
                    items,
                    initialBalance,
                    referenceYear: refYear,
                    referenceMonth: refMonth,
                    horizonMonths: ahead + 1,
                })[ahead]?.balance;
        }

        const firstNegative = series.find((p) => p.balance < 0);
        const end = series[series.length - 1];
        const preview = firstNegative
            ? { kind: "no-funds" as const, monthLabel: `${MONTH_NAMES[firstNegative.month]} de ${firstNegative.year}`, balance: firstNegative.balance }
            : { kind: "arrives" as const, monthLabel: `${MONTH_NAMES[end.month]} de ${end.year}`, balance: end.balance };

        return {
            scenarioId,
            items,
            categories,
            currencySymbol,
            initialBalance,
            balanceDate: scenario?.balanceDate,
            // First run: nothing planned and no balance written down yet.
            needsBalance: items.length === 0 && !scenario?.balanceDate,
            cushion,
            savingsGoal: scenario?.savingsGoal ?? 0,
            capitalGoal: scenario?.capitalGoal ?? 0,
            activeMonth,
            activeYear,
            isEmpty: items.length === 0,
            income,
            expenses,
            margin,
            split,
            rows,
            preview,
            lowest,
            isBrowsing,
            browsedKey: `${activeYear}-${activeMonth}`,
            browsedBalance,
        };
    }, [items, categories, currencySymbol, initialBalance, cushion, scenario, scenarioId, activeMonth, activeYear]);
};
