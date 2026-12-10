import type { MonthStatus } from "@/ui/components/board/status";
import { MONTH_NAMES } from "@/ui/components/board/status";
import type { ProjectionModel, ProjectionRow } from "./useProjectionModel";

export interface ProjectionVerdict {
    text: string;
    /** The plate that goes with it: the worst the plan gets up to the destination. */
    status: MonthStatus;
}

/** "este mes" / "en marzo de 2027". */
const when = (r: ProjectionRow) => (r.isCurrent ? "este mes" : `en ${r.longLabel}`);

/** The month you are back over the line; the year is left out when it is the same one. */
const backIn = (from: ProjectionRow, back: ProjectionRow) =>
    back.year === from.year && !from.isCurrent ? `en ${MONTH_NAMES[back.month]}` : `en ${back.longLabel}`;

/** Nothing to add when the crossing is the destination itself. */
const tail = (from: ProjectionRow, destination: ProjectionRow, words: string) =>
    from.key === destination.key ? "" : ` ${words} ${destination.longLabel}`;

/**
 * The answer Proyección leads with, in one sentence: when the plan crosses
 * a line (zero, then the cushion) and when it comes back over it, or that
 * it never does.
 */
export const projectionVerdict = (model: Pick<ProjectionModel, "noFunds" | "belowCushion" | "cushion" | "destination">): ProjectionVerdict => {
    const { noFunds, belowCushion, cushion, destination } = model;
    if (noFunds) {
        const { from, back } = noFunds;
        return {
            text: back
                ? `Te quedas sin fondos ${when(from)} y vuelves a tenerlos ${backIn(from, back)}.`
                : `Te quedas sin fondos ${when(from)}${tail(from, destination, "y no los recuperas antes de")}.`,
            status: "no-funds",
        };
    }
    if (belowCushion) {
        const { from, back } = belowCushion;
        return {
            text: back
                ? `Bajas de tu colchón ${when(from)} y vuelves ${backIn(from, back)}.`
                : `Bajas de tu colchón ${when(from)}${tail(from, destination, "y no vuelves antes de")}.`,
            status: "below-cushion",
        };
    }
    return { text: cushion > 0 ? "Nunca bajas de tu colchón." : "Nunca te quedas sin fondos.", status: "on-time" };
};
