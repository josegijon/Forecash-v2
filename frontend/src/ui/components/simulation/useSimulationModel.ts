import { useMemo } from "react";

import { projectBalanceSeries, type CashflowItem } from "@core";

import { useActiveScenario, useCategoryStore, useCurrencySymbol, useScenarioItems } from "@/store";
import { MONTH_NAMES, MONTH_SHORT, statusFor, type MonthStatus } from "@/ui/components/board/status";
import { GOAL_LOOKAHEAD, resolveDestination, type Stop } from "@/ui/components/projection/destinations";
import { applyChanges, changeKey, liveChanges, type Change } from "./changes";
import { useScenarioDraft } from "./useSimulationDraft";

export interface ComparePoint {
    /** "HOY", "MAR 27" */
    label: string;
    /** "marzo de 2027"; undefined for today. */
    longLabel?: string;
    base: number;
    sim: number;
}

export interface ChangeLine {
    key: string;
    change: Change;
    /** The plan item it touches; undefined for an added item. */
    item?: CashflowItem;
    /** How much more (or less) the balance is at the destination because of this change alone. */
    effect: number;
}

export interface Low {
    balance: number;
    longLabel: string;
    status: MonthStatus;
    /** First month below the cushion / below zero up to the destination, if any. */
    firstBelowCushion?: string;
    firstNoFunds?: string;
}

const longLabelOf = (p: { year: number; month: number }) => `${MONTH_NAMES[p.month]} de ${p.year}`;

/**
 * Everything Simulaciones reads: the plan as it is, the plan with the
 * changes being tried, and what each change does at the destination. The
 * destination is resolved from the plan as it is, so it is the same month
 * Proyección shows.
 */
export const useSimulationModel = (requested: Stop | null) => {
    const scenario = useActiveScenario();
    const scenarioId = scenario?.id ?? "";
    const items = useScenarioItems(scenarioId);
    const draft = useScenarioDraft(scenarioId);
    const categories = useCategoryStore((s) => s.categories);
    const currencySymbol = useCurrencySymbol();

    const initialBalance = scenario?.initialBalance ?? 0;
    const cushion = scenario?.cushionBalance ?? 0;
    const capitalGoal = scenario?.capitalGoal ?? 0;

    const computed = useMemo(() => {
        const now = new Date();
        const referenceYear = now.getFullYear();
        const referenceMonth = now.getMonth();
        const project = (list: CashflowItem[]) =>
            projectBalanceSeries({ items: list, initialBalance, referenceYear, referenceMonth, horizonMonths: GOAL_LOOKAHEAD });

        const { series: base, stops, stopIndex, stop } = resolveDestination({
            items,
            initialBalance,
            capitalGoal,
            referenceYear,
            referenceMonth,
            requested,
        });

        const changes = liveChanges(items, draft);
        const simItems = applyChanges(items, changes, scenarioId);
        const sim = changes.length ? project(simItems) : base;
        const m = stop.months;

        const points: ComparePoint[] = [
            { label: "HOY", base: initialBalance, sim: initialBalance },
            ...base.slice(0, m + 1).map((p, i) => ({
                label: `${MONTH_SHORT[p.month]} ${String(p.year).slice(2)}`,
                longLabel: longLabelOf(p),
                base: p.balance,
                sim: sim[i].balance,
            })),
        ];

        // Each change on its own; the balance is a sum over items, so these add up to the total.
        const lines: ChangeLine[] = changes.map((change) => ({
            key: changeKey(change),
            change,
            item: change.kind === "add" ? undefined : items.find((i) => i.id === change.itemId),
            effect: project(applyChanges(items, [change], scenarioId))[m].balance - base[m].balance,
        }));

        const lowestOf = (series: typeof base): Low => {
            const span = series.slice(0, m + 1);
            const low = span.reduce((a, p) => (p.balance < a.balance ? p : a), span[0]);
            const below = span.find((p) => statusFor(p.balance, cushion) !== "on-time");
            const broke = span.find((p) => p.balance < 0);
            return {
                balance: low.balance,
                longLabel: longLabelOf(low),
                status: statusFor(low.balance, cushion),
                firstBelowCushion: below && longLabelOf(below),
                firstNoFunds: broke && longLabelOf(broke),
            };
        };

        const goalAt = (series: typeof base) => {
            if (capitalGoal <= 0) return null;
            if (initialBalance >= capitalGoal) return { index: 0, label: "Ya lo tienes" };
            const i = series.findIndex((p) => p.balance >= capitalGoal);
            return i < 0 ? { index: -1, label: "Más de 10 años" } : { index: i, label: longLabelOf(series[i]) };
        };

        return {
            stops,
            stopIndex,
            stop,
            destinationLabel: longLabelOf(base[m]),
            points,
            lines,
            simItems,
            hasChanges: changes.length > 0,
            baseAtDestination: base[m].balance,
            simAtDestination: sim[m].balance,
            difference: sim[m].balance - base[m].balance,
            lowest: { base: lowestOf(base), sim: lowestOf(sim) },
            goal: capitalGoal > 0 ? { amount: capitalGoal, base: goalAt(base)!, sim: goalAt(sim)! } : null,
        };
    }, [items, draft, initialBalance, cushion, capitalGoal, requested, scenarioId]);

    return {
        scenarioId,
        scenarioName: scenario?.name ?? "",
        items,
        categories,
        currencySymbol,
        cushion,
        isEmpty: items.length === 0,
        ...computed,
    };
};

export type SimulationModel = ReturnType<typeof useSimulationModel>;
