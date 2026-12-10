import { z } from "zod";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { createValidatedMerge } from "@/store/persist-validation";
import {
    FinancialAmountSchema,
    FrequencySchema,
    IdSchema,
    ISODateStringSchema,
    ItemTypeSchema,
    NameSchema,
} from "@/schemas/primitives";
import { changeKey, type Change } from "./changes";

const ChangeSchema = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("remove"), itemId: IdSchema }),
    z.object({
        kind: z.literal("edit"),
        itemId: IdSchema,
        amount: FinancialAmountSchema.optional(),
        startDate: ISODateStringSchema.optional(),
        endDate: ISODateStringSchema.nullable().optional(),
    }),
    z.object({
        kind: z.literal("add"),
        id: IdSchema,
        item: z.object({
            type: ItemTypeSchema,
            name: NameSchema,
            amount: FinancialAmountSchema,
            categoryId: IdSchema,
            frequency: FrequencySchema,
            startDate: ISODateStringSchema,
            endDate: ISODateStringSchema.optional(),
        }),
    }),
]);

const DraftPersistedSchema = z.object({
    byScenario: z.record(z.string(), z.array(ChangeSchema).max(500)),
});

interface DraftState {
    byScenario: Record<string, Change[]>;
    /** Adds a change, replacing any earlier change to the same item. */
    put: (scenarioId: string, change: Change) => void;
    drop: (scenarioId: string, key: string) => void;
    clear: (scenarioId: string) => void;
    /** Puts a whole list back (undo of a discard). */
    restore: (scenarioId: string, changes: Change[]) => void;
}

/**
 * The changes tried in Simulaciones, per scenario. Persisted, so a test
 * survives a reload until it is saved, applied or discarded.
 */
export const useSimulationDraft = create<DraftState>()(
    persist(
        (set) => ({
            byScenario: {},
            put: (scenarioId, change) =>
                set((s) => {
                    const list = s.byScenario[scenarioId] ?? [];
                    const key = changeKey(change);
                    const at = list.findIndex((c) => changeKey(c) === key);
                    const next = at >= 0 ? list.map((c, i) => (i === at ? change : c)) : [...list, change];
                    return { byScenario: { ...s.byScenario, [scenarioId]: next } };
                }),
            drop: (scenarioId, key) =>
                set((s) => ({
                    byScenario: { ...s.byScenario, [scenarioId]: (s.byScenario[scenarioId] ?? []).filter((c) => changeKey(c) !== key) },
                })),
            clear: (scenarioId) =>
                set((s) => {
                    const rest = { ...s.byScenario };
                    delete rest[scenarioId];
                    return { byScenario: rest };
                }),
            restore: (scenarioId, changes) => set((s) => ({ byScenario: { ...s.byScenario, [scenarioId]: changes } })),
        }),
        {
            name: "simulation-draft",
            version: 1,
            partialize: (s) => ({ byScenario: s.byScenario }),
            merge: createValidatedMerge<DraftState>(DraftPersistedSchema, "simulationDraft"),
        },
    ),
);

const EMPTY: Change[] = [];
export const useScenarioDraft = (scenarioId: string) => useSimulationDraft((s) => s.byScenario[scenarioId] ?? EMPTY);
