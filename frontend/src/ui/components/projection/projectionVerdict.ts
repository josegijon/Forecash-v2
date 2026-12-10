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

/** A later month, without the year when it repeats the earlier one's. */
const after = (earlier: ProjectionRow, later: ProjectionRow) =>
    later.year === earlier.year && !earlier.isCurrent ? `en ${MONTH_NAMES[later.month]}` : `en ${later.longLabel}`;

interface Episode {
    from: ProjectionRow;
    back?: ProjectionRow;
    again?: ProjectionRow;
}

/**
 * One crossing told whole: when you go under, when you come back, and
 * whether you go under again before the destination.
 */
const tell = (
    { from, back, again }: Episode,
    destination: ProjectionRow,
    words: { under: string; back: string; again: string; never: string; notBack: string },
) => {
    if (!back) return from.key === destination.key ? `${words.under} ${when(from)}.` : `${words.under} ${when(from)} ${words.notBack} ${destination.longLabel}.`;
    if (again) return `${words.under} ${when(from)}, ${words.back} ${after(from, back)} y ${words.again} ${after(back, again)}.`;
    // Nothing more to say when the destination is the month you come back.
    if (back.key === destination.key) return `${words.under} ${when(from)} y ${words.back} ${after(from, back)}.`;
    return `${words.under} ${when(from)} y ${words.back} ${after(from, back)}; después ${words.never}.`;
};

/**
 * The answer Proyección leads with, in one sentence: when the plan crosses
 * a line (zero, then the cushion), when it comes back over it and whether
 * it crosses again, or that it never does.
 */
export const projectionVerdict = (model: Pick<ProjectionModel, "noFunds" | "belowCushion" | "cushion" | "destination">): ProjectionVerdict => {
    const { noFunds, belowCushion, cushion, destination } = model;
    if (noFunds)
        return {
            text: tell(noFunds, destination, {
                under: "Te quedas sin fondos",
                back: "vuelves a tenerlos",
                again: "te quedas sin ellos otra vez",
                never: "no vuelves a quedarte sin ellos",
                notBack: "y no los recuperas antes de",
            }),
            status: "no-funds",
        };
    if (belowCushion)
        return {
            text: tell(belowCushion, destination, {
                under: "Bajas de tu colchón",
                back: "lo recuperas",
                again: "vuelves a bajar",
                never: "no vuelves a bajar",
                notBack: "y no lo recuperas antes de",
            }),
            status: "below-cushion",
        };
    return { text: cushion > 0 ? "Nunca bajas de tu colchón." : "Nunca te quedas sin fondos.", status: "on-time" };
};
