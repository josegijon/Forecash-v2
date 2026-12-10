import { validateCashflowItem, type CashflowItem, type InvariantViolation, type ISODateString } from "@core";

/** An item as typed in the editor, before it belongs to a scenario. */
export type ItemDraft = Omit<CashflowItem, "id" | "scenarioId">;

/**
 * One thing tried on the plan without touching it. At most one change per
 * plan item, so each change's effect is independent and they add up.
 */
export type Change =
    | { kind: "remove"; itemId: string }
    | {
        kind: "edit";
        itemId: string;
        amount?: number;
        /** The month it lands (one-off) or starts (recurring). */
        startDate?: ISODateString;
        /** For recurring items: the last month; null = no end. */
        endDate?: ISODateString | null;
    }
    | { kind: "add"; id: string; item: ItemDraft };

export const changeKey = (c: Change) => (c.kind === "add" ? c.id : c.itemId);

const edited = (item: CashflowItem, c: Extract<Change, { kind: "edit" }>): CashflowItem => {
    const next: CashflowItem = {
        ...item,
        amount: c.amount ?? item.amount,
        startDate: c.startDate ?? item.startDate,
        endDate: c.endDate === undefined ? item.endDate : c.endDate ?? undefined,
    };
    if (next.endDate === undefined) delete (next as { endDate?: ISODateString }).endDate;
    return next;
};

/** The plan with the changes applied. Changes to items that no longer exist are ignored. */
export const applyChanges = (items: CashflowItem[], changes: Change[], scenarioId: string): CashflowItem[] => {
    const byItem = new Map(changes.filter((c) => c.kind !== "add").map((c) => [changeKey(c), c]));
    const kept = items.flatMap((item) => {
        const c = byItem.get(item.id);
        if (!c) return [item];
        if (c.kind === "remove") return [];
        return c.kind === "edit" ? [edited(item, c)] : [item];
    });
    const added = changes.flatMap((c) => (c.kind === "add" ? [{ ...c.item, id: c.id, scenarioId }] : []));
    return [...kept, ...added];
};

/** Changes whose item still exists in the plan (an item may be deleted in Planificación meanwhile). */
export const liveChanges = (items: CashflowItem[], changes: Change[]) => {
    const ids = new Set(items.map((i) => i.id));
    return changes.filter((c) => c.kind === "add" || ids.has(c.itemId));
};

const PROBLEMS: Partial<Record<InvariantViolation, string>> = {
    AMOUNT_MUST_BE_POSITIVE: "El importe tiene que ser mayor que cero.",
    END_DATE_BEFORE_START_DATE: "No puede acabar antes de empezar.",
};

/** What is wrong with an item after an edit, in words, if anything. */
export const editProblem = (item: CashflowItem, c: Extract<Change, { kind: "edit" }>) => {
    const violation = validateCashflowItem(edited(item, c))[0];
    return violation ? PROBLEMS[violation] ?? "Ese cambio no es válido." : undefined;
};
