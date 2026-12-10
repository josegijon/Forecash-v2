import { calculateMonthlyExpenses, calculateMonthlyIncome, projectBalanceSeries } from "@core";

import { sampleItems, SAMPLE_SETTINGS } from "@/services";
import { MONTH_NAMES, MONTH_SHORT, statusFor } from "@/ui/components/board/status";

/** Rows the hero board shows: from this month to just past the deposit. */
const ROWS = 5;
/** The example's destination, in months from now. */
const HORIZON = 12; // Proyección opens here too: the example's last event (the loan's end) is within a year.

/**
 * The hero board's figures, computed from the very scenario "Probar con un
 * ejemplo" creates, so what the landing shows is what the app will show.
 */
export const buildSampleBoard = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const items = sampleItems(year, month, (id) => id).map((item, i) => ({ ...item, id: `sample-${i}`, scenarioId: "sample" }));
    const series = projectBalanceSeries({
        items,
        initialBalance: SAMPLE_SETTINGS.initialBalance,
        referenceYear: year,
        referenceMonth: month,
        horizonMonths: HORIZON,
    });

    const rows = series.slice(0, ROWS).map((p) => {
        const income = calculateMonthlyIncome({ items, year: p.year, month: p.month });
        const expenses = calculateMonthlyExpenses({ items, year: p.year, month: p.month });
        return {
            key: `${p.year}-${p.month}`,
            label: `${MONTH_SHORT[p.month]} ${String(p.year).slice(2)}`,
            margin: income - expenses,
            balance: p.balance,
            status: statusFor(p.balance, SAMPLE_SETTINGS.cushion),
        };
    });

    const end = series[HORIZON];
    return { rows, destination: { label: `${MONTH_NAMES[end.month]} de ${end.year}`, balance: end.balance } };
};
