import { ChevronLeft, ChevronRight } from "lucide-react";

import { FlapNumber } from "@/ui/components/board/FlapNumber";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { money, spokenMoney } from "@/ui/components/planning/money";
import type { ProjectionModel, Stop } from "./useProjectionModel";

interface DestinationBandProps {
    model: ProjectionModel;
    onStopChange: (stop: Stop) => void;
}

const Label = ({ children }: { children: React.ReactNode }) => (
    <span className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700">
        {children}
    </span>
);

const keyClass =
    "grid h-8 w-7 place-items-center rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board " +
    "disabled:pointer-events-none disabled:opacity-30 cursor-pointer";

/**
 * Proyección's lead: where this plan takes you. The destination month in
 * the sentence is the horizon picker; the balance you arrive with sits on
 * flaps. Beside it, the lowest point on the way and the capital goal.
 */
export const DestinationBand = ({ model, onStopChange }: DestinationBandProps) => {
    const { destination, lowest, goal, currencySymbol, stops, stopIndex, stop } = model;
    const index = stopIndex;

    return (
        <section aria-label="Destino del plan" className="rounded-md bg-hall-50 px-5 py-5 md:px-7 md:py-6">
            <div className="flex flex-wrap items-end gap-x-12 gap-y-5">
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                        <span className="font-display text-[15px] font-semibold uppercase tracking-[0.12em] text-hall-700">
                            Con este plan llegas a
                        </span>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <button
                            type="button"
                            onClick={() => onStopChange(stops[index - 1])}
                            disabled={index === 0}
                            aria-label="Destino más cercano"
                            className={keyClass}
                        >
                            <ChevronLeft size={18} aria-hidden />
                        </button>
                        <span
                            aria-live="polite"
                            className="rounded-[3px] px-1.5 py-0.5 font-display text-[15px] font-bold uppercase tracking-[0.12em] text-board"
                        >
                            {destination.longLabel}
                            {stop.kind === "goal" && (
                                <span className="ml-1.5 text-on-time">· tu objetivo</span>
                            )}
                        </span>
                        <button
                            type="button"
                            onClick={() => onStopChange(stops[index + 1])}
                            disabled={index === stops.length - 1}
                            aria-label="Destino más lejano"
                            className={keyClass}
                        >
                            <ChevronRight size={18} aria-hidden />
                        </button>
                        </span>
                        <span className="font-display text-[15px] font-semibold uppercase tracking-[0.12em] text-hall-700">
                            con
                        </span>
                    </div>
                    <FlapNumber
                        value={money(destination.balance, currencySymbol, 0)}
                        label={`Saldo en ${destination.longLabel}: ${spokenMoney(destination.balance, currencySymbol)}`}
                        tone={destination.balance < 0 ? "no-funds" : "glyph"}
                    />
                </div>

                <dl className="flex flex-wrap gap-x-10 gap-y-4 pb-1 xl:ml-auto">
                    <div className="flex flex-col gap-1">
                        <dt><Label>Punto más bajo</Label></dt>
                        <dd className="flex items-center gap-2.5">
                            <span className="font-display text-[28px] font-semibold leading-none">
                                {money(lowest.balance, currencySymbol, 0)}
                            </span>
                            {lowest.status !== "on-time" && <StatusPlate status={lowest.status} />}
                        </dd>
                        <dd className="text-sm text-hall-700">a final de {lowest.longLabel}</dd>
                    </div>

                    {goal && (
                        <div className="flex flex-col gap-1">
                            <dt><Label>Objetivo de {money(goal.amount, currencySymbol, 0)}</Label></dt>
                            {goal.alreadyThere ? (
                                <dd className="font-display text-[28px] font-semibold leading-none text-on-time">Ya lo tienes</dd>
                            ) : goal.reachedAt ? (
                                <>
                                    <dd className="font-display text-[28px] font-semibold uppercase leading-none text-on-time">
                                        {goal.reachedAt.label}
                                    </dd>
                                    <dd className="text-sm text-hall-700">lo alcanzas en {goal.reachedAt.longLabel}</dd>
                                </>
                            ) : (
                                <>
                                    <dd className="font-display text-[28px] font-semibold leading-none">
                                        Faltan {money(goal.shortBy, currencySymbol, 0)}
                                    </dd>
                                    <dd className="text-sm text-hall-700">
                                        para {destination.longLabel}
                                        {goal.reachedLater && <> · lo alcanzas en {goal.reachedLater}</>}
                                    </dd>
                                </>
                            )}
                        </div>
                    )}
                </dl>
            </div>
        </section>
    );
};
