import { addMonths, parseISODate, toISOFirstOfMonth } from "@core";

import { MONTH_NAMES } from "@/ui/components/board/status";
import { money, signedMoney } from "@/ui/components/planning/money";
import { FREQUENCY_LABELS } from "@/ui/utils/frequencyLabels";
import type { ChangeLine } from "./useSimulationModel";

/** "mayo 2027" */
export const monthOf = (iso?: string) => {
    if (!iso) return "sin fin";
    const d = parseISODate(iso);
    return `${MONTH_NAMES[d.month]} ${d.year}`;
};

/** Months from this one to ten years ahead, as first-of-month ISO dates. */
export const monthOptions = () => {
    const now = new Date();
    const from = { year: now.getFullYear(), month: now.getMonth() };
    return Array.from({ length: 121 }, (_, i) => {
        const ym = addMonths(from, i);
        return { value: toISOFirstOfMonth(ym), label: `${MONTH_NAMES[ym.month]} ${ym.year}` };
    });
};

/** What a change says in its line: the item, and what was tried with it. */
export const describeChange = (line: ChangeLine, currencySymbol: string) => {
    const { change, item } = line;
    if (change.kind === "add") {
        const signed = change.item.type === "expense" ? -change.item.amount : change.item.amount;
        return {
            name: change.item.name,
            detail: `Nueva · ${signedMoney(signed, currencySymbol, 0)} ${FREQUENCY_LABELS[change.item.frequency].toLowerCase()}`,
        };
    }
    const name = item?.name ?? "";
    if (change.kind === "remove" || !item) return { name, detail: "Sin esta partida" };

    const parts: string[] = [];
    if (change.amount !== undefined) parts.push(`${money(item.amount, currencySymbol, 0)} → ${money(change.amount, currencySymbol, 0)}`);
    if (change.startDate !== undefined)
        parts.push(`${item.frequency === "once" ? "en" : "desde"} ${monthOf(item.startDate)} → ${monthOf(change.startDate)}`);
    if (change.endDate !== undefined) parts.push(`hasta ${monthOf(item.endDate)} → ${monthOf(change.endDate ?? undefined)}`);
    return { name, detail: parts.join(" · ") };
};
