import { create } from "zustand";

import type { Stop } from "./useProjectionModel";

/**
 * The destination the visitor picked on Proyección, per scenario. Kept in
 * memory only: it survives moving between pages, and a new visit starts
 * again from the default (the plan's last dated event).
 */
export const useProjectionStop = create<{
    byScenario: Record<string, Stop>;
    setStop: (scenarioId: string, stop: Stop) => void;
}>((set) => ({
    byScenario: {},
    setStop: (scenarioId, stop) => set((s) => ({ byScenario: { ...s.byScenario, [scenarioId]: stop } })),
}));
