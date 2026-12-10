import { money } from "@/ui/components/planning/money";
import type { Low } from "./useSimulationModel";

export interface LowVerdict {
    text: string;
    /** good / bad: a line (the cushion, zero) is no longer / newly crossed. plain: no line changes. */
    tone: "good" | "bad" | "plain";
}

/**
 * What the changes do to the worst month, in one sentence. Crossing a
 * line (zero, the cushion) is the answer, so it comes first. When no line
 * changes, the sentence says where you stand against the cushion: the
 * before → after figures already show the amount.
 */
export const lowVerdict = (base: Low, sim: Low, cushion: number, currencySymbol: string): LowVerdict => {
    if (base.status === "no-funds" && sim.status !== "no-funds") return { text: "Ya no te quedas sin fondos.", tone: "good" };
    if (base.status !== "no-funds" && sim.status === "no-funds")
        return { text: `Te quedarías sin fondos en ${sim.firstNoFunds ?? sim.longLabel}.`, tone: "bad" };
    if (base.status === "below-cushion" && sim.status === "on-time") return { text: "Ya no bajas de tu colchón.", tone: "good" };
    if (base.status === "on-time" && sim.status === "below-cushion")
        return { text: `Bajarías de tu colchón en ${sim.firstBelowCushion ?? sim.longLabel}.`, tone: "bad" };

    if (sim.status === "no-funds") return { text: `Sigues sin fondos desde ${sim.firstNoFunds ?? sim.longLabel}.`, tone: "plain" };
    if (sim.status === "below-cushion")
        return {
            text: `Sigues ${money(cushion - sim.balance, currencySymbol, 0)} por debajo de tu colchón de ${money(cushion, currencySymbol, 0)}.`,
            tone: "plain",
        };
    return { text: cushion > 0 ? "Sigues en hora: nunca bajas de tu colchón." : "Sigues en hora: nunca te quedas sin fondos.", tone: "plain" };
};
