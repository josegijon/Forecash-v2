import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toISODateString, type ISODateString, type Scenario } from "@core";
import { ScenarioPersistedSchema } from "@/schemas/store.schemas";
import { createValidatedMerge } from "./persist-validation";

export type { Scenario };

interface ScenarioState {
    scenarios: Scenario[];
    activeScenarioId: string;

    addScenario: (name: string) => string;
    removeScenario: (id: string) => string | null;
    removeAllScenarios: () => void;
    renameScenario: (id: string, newName: string) => void;
    duplicateScenario: (id: string) => string | null;

    setActiveScenario: (id: string) => void;

    /** Stamps today's date unless one is given; null leaves it without a date. */
    setInitialBalance: (id: string, balance: number, balanceDate?: ISODateString | null) => void;
    setSavingsGoal: (id: string, goal: number) => void;
    setCushionBalance: (id: string, cushion: number) => void;
    setCapitalGoal: (id: string, capitalGoal: number | undefined) => void;
}

const DEFAULT_ID = "scenario-1";

const createDefaultScenario = (): Scenario => ({
    id: DEFAULT_ID,
    name: "Escenario principal",
    initialBalance: 0,
    savingsGoal: 0,
    cushionBalance: 0,
    capitalGoal: undefined,
});

const isFiniteNumber = (v: number): boolean => Number.isFinite(v);

const todayISO = (): ISODateString => {
    const d = new Date();
    return toISODateString(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
};

export const useScenarioStore = create<ScenarioState>()(
    persist(
        (set, get) => ({
            scenarios: [createDefaultScenario()],
            activeScenarioId: DEFAULT_ID,

            addScenario: (name) => {
                const newScenario: Scenario = {
                    id: crypto.randomUUID(),
                    name,
                    initialBalance: 0,
                    savingsGoal: 0,
                    cushionBalance: 0,
                    capitalGoal: undefined,
                };
                set((state) => ({
                    scenarios: [...state.scenarios, newScenario],
                }));
                return newScenario.id;
            },

            removeScenario: (id) => {
                const state = get();
                if (state.scenarios.length <= 1) return null;

                const remaining = state.scenarios.filter((s) => s.id !== id);
                const newActiveId =
                    state.activeScenarioId === id
                        ? remaining[0].id
                        : state.activeScenarioId;

                set({ scenarios: remaining, activeScenarioId: newActiveId });
                return newActiveId;
            },

            removeAllScenarios: () => {
                set({
                    scenarios: [createDefaultScenario()],
                    activeScenarioId: DEFAULT_ID,
                });
            },

            renameScenario: (id, newName) => {
                set((state) => ({
                    scenarios: state.scenarios.map((s) =>
                        s.id === id ? { ...s, name: newName } : s,
                    ),
                }));
            },

            duplicateScenario: (id) => {
                const state = get();
                const source = state.scenarios.find((s) => s.id === id);
                if (!source) return null;

                const newScenario: Scenario = {
                    ...source,
                    id: crypto.randomUUID(),
                    name: `${source.name} (copia)`,
                };
                set((state) => ({
                    scenarios: [...state.scenarios, newScenario],
                }));
                return newScenario.id;
            },

            setActiveScenario: (id) => {
                const exists = get().scenarios.some((s) => s.id === id);
                if (!exists) return;
                set({ activeScenarioId: id });
            },

            setInitialBalance: (id, balance, balanceDate) => {
                if (!isFiniteNumber(balance)) return;
                const date = balanceDate === undefined ? todayISO() : balanceDate ?? undefined;
                set((state) => ({
                    scenarios: state.scenarios.map((s) =>
                        s.id === id ? { ...s, initialBalance: balance, balanceDate: date } : s,
                    ),
                }));
            },

            setSavingsGoal: (id, goal) => {
                if (!isFiniteNumber(goal) || goal < 0) return;
                set((state) => ({
                    scenarios: state.scenarios.map((s) =>
                        s.id === id ? { ...s, savingsGoal: goal } : s,
                    ),
                }));
            },

            setCushionBalance: (id, cushion) => {
                if (!isFiniteNumber(cushion) || cushion < 0) return;
                set((state) => ({
                    scenarios: state.scenarios.map((s) =>
                        s.id === id ? { ...s, cushionBalance: cushion } : s,
                    ),
                }));
            },

            setCapitalGoal: (id, capitalGoal) => {
                if (capitalGoal !== undefined && (!isFiniteNumber(capitalGoal) || capitalGoal < 0))
                    return;
                set((state) => ({
                    scenarios: state.scenarios.map((s) =>
                        s.id === id ? { ...s, capitalGoal } : s,
                    ),
                }));
            },
        }),
        {
            name: "scenario-storage",
            partialize: (state) => ({
                scenarios: state.scenarios,
                activeScenarioId: state.activeScenarioId,
            }),
            version: 2,
            merge: createValidatedMerge<ScenarioState>(
                ScenarioPersistedSchema,
                "scenarioStore",
            ),
        },
    ),
);

export const useActiveScenario = () =>
    useScenarioStore((s) =>
        s.scenarios.find((sc) => sc.id === s.activeScenarioId),
    );