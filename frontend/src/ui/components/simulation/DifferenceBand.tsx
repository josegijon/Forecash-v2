import { FlapNumber } from "@/ui/components/board/FlapNumber";
import { money, spokenMoney } from "@/ui/components/planning/money";
import { DestinationPicker } from "@/ui/components/projection/DestinationPicker";
import type { Stop } from "@/ui/components/projection/destinations";
import { cn } from "@/ui/utils/cn";
import type { SimulationModel } from "./useSimulationModel";

const phrase = "font-display text-[15px] font-semibold uppercase tracking-[0.12em] text-hall-700";

/**
 * Simulaciones' lead: how much more (or less) the changes leave you with
 * at the destination, on flaps. Before anything is tried it only invites.
 */
export const DifferenceBand = ({ model, onStopChange }: { model: SimulationModel; onStopChange: (stop: Stop) => void }) => {
    const { stops, stopIndex, destinationLabel, difference, hasChanges, baseAtDestination, simAtDestination, currencySymbol } = model;
    const picker = <DestinationPicker stops={stops} index={stopIndex} label={destinationLabel} onChange={onStopChange} />;
    const word = difference > 0 ? "más" : difference < 0 ? "menos" : "lo mismo";

    return (
        <section aria-label="Diferencia al destino" className="rounded-md bg-hall-50 px-5 py-5 md:px-7 md:py-6">
            {!hasChanges ? (
                <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                        <span className={phrase}>¿Y si…? Prueba un cambio y verás cuánto ganas o pierdes en</span>
                        {picker}
                    </div>
                    <p className="text-sm text-hall-700">
                        Sin cambios llegas con {money(baseAtDestination, currencySymbol, 0)}.
                    </p>
                </div>
            ) : (
                <div className="flex flex-wrap items-end gap-x-12 gap-y-5">
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                            <span className={phrase}>Con estos cambios llegas a</span>
                            {picker}
                            <span className={phrase}>con</span>
                        </div>
                        <div className="flex items-end gap-3">
                            <FlapNumber
                                value={money(Math.abs(difference), currencySymbol, 0)}
                                label={`${spokenMoney(Math.abs(difference), currencySymbol)} ${word} en ${destinationLabel}`}
                                tone={difference < 0 ? "no-funds" : "glyph"}
                            />
                            {difference !== 0 && (
                                <span
                                    className={cn(
                                        "pb-1 font-display text-[28px] font-bold uppercase leading-none tracking-[0.06em]",
                                        difference > 0 ? "text-on-time" : "text-destructive",
                                    )}
                                    aria-hidden
                                >
                                    {word}
                                </span>
                            )}
                        </div>
                    </div>

                    <dl className="flex gap-x-8 pb-1 xl:ml-auto">
                        <div className="flex flex-col gap-1">
                            <dt className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700">Sin cambios</dt>
                            <dd className="font-display text-[28px] font-semibold leading-none text-hall-700">{money(baseAtDestination, currencySymbol, 0)}</dd>
                        </div>
                        <div aria-hidden className="self-end pb-0.5 font-display text-[28px] leading-none text-hall-500">→</div>
                        <div className="flex flex-col gap-1">
                            <dt className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700">Con cambios</dt>
                            <dd className={cn("font-display text-[28px] font-semibold leading-none", simAtDestination < 0 && "text-destructive")}>
                                {money(simAtDestination, currencySymbol, 0)}
                            </dd>
                        </div>
                    </dl>
                </div>
            )}
        </section>
    );
};
