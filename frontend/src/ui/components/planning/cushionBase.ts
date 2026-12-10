import { addMonths, isActiveMonth, projectBalanceSeries, type CashflowItem } from "@core";

/** Categories you would cut first if you stopped earning: Suscripciones, Ocio y viajes. */
export const NON_ESSENTIAL_CATEGORIES = new Set(["cat-7", "cat-10"]);

/** How far ahead to look for the month the cushion is reached. */
const REACH_LOOKAHEAD = 120;

export interface RecurringExpense {
    item: CashflowItem;
    /** Average per month over the next year (an annual 480 € is 40 €). */
    monthly: number;
}

/**
 * Recurring expenses (one-offs left out) with their average monthly cost
 * over the next 12 months, most expensive first; items that do not occur
 * in that year are dropped.
 */
export const recurringExpenses = (items: CashflowItem[], now = new Date()): RecurringExpense[] => {
    const from = { year: now.getFullYear(), month: now.getMonth() };
    const out: RecurringExpense[] = [];
    for (const item of items) {
        if (item.type !== "expense" || item.frequency === "once") continue;
        let total = 0;
        for (let i = 0; i < 12; i++) {
            const { year, month } = addMonths(from, i);
            if (isActiveMonth({ item, year, month })) total += item.amount;
        }
        if (total > 0) out.push({ item, monthly: total / 12 });
    }
    return out.sort((a, b) => b.monthly - a.monthly);
};

/**
 * The first month the plan's balance reaches `amount`, or null if it does
 * not within ten years. Index 0 is the current month.
 */
export const monthReaching = (items: CashflowItem[], initialBalance: number, amount: number, now = new Date()) => {
    const series = projectBalanceSeries({
        items,
        initialBalance,
        referenceYear: now.getFullYear(),
        referenceMonth: now.getMonth(),
        horizonMonths: REACH_LOOKAHEAD,
    });
    return series.find((p) => p.balance >= amount) ?? null;
};
