import { FlapNumber } from "@/ui/components/board/FlapNumber";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { euros, money } from "@/ui/components/planning/money";
import { DestinationPicker } from "@/ui/components/projection/DestinationPicker";
import type { Stop } from "@/ui/components/projection/destinations";
import { useWindowWidth } from "@/ui/hooks/useWindowWidth";
import { cn } from "@/ui/utils/cn";
import { lowVerdict } from "./lowVerdict";
import type { Low, SimulationModel } from "./useSimulationModel";

const phrase = "font-display text-[15px] font-semibold uppercase tracking-[0.12em] text-hall-700";
const caps = "font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700";
const display = "font-display text-[28px] font-bold uppercase leading-none tracking-[0.04em] sm:text-[34px]";

/** Whole euros, as the band shows them: "1.300 euros", "menos 26.945 euros". */
const spoken = (n: number, symbol: string) => `${n < 0 ? "menos " : ""}${euros(n, 0)} ${symbol === "€" ? "euros" : symbol}`;

/** Opens "Probar un cambio" in the changes panel: the band invites, the panel is where it happens. */
const startTrying = () => document.querySelector<HTMLButtonElement>('[data-focus="trigger"]')?.click();

/** A figure and its plate, never split across lines. */
const Figure = ({ low, size, plate, currencySymbol }: { low: Low; size: "before" | "after"; plate: boolean; currencySymbol: string }) => (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
        <span
            className={cn(
                "font-display font-semibold leading-none tabular-nums",
                size === "before" ? "text-[20px] text-hall-700" : "text-[28px]",
                low.balance < 0 && size === "after" && "text-destructive",
            )}
        >
            {money(low.balance, currencySymbol, 0)}
        </span>
        {plate && <StatusPlate status={low.status} className={size === "before" ? "px-2 py-0.5 text-xs" : undefined} />}
    </span>
);

/**
 * Simulaciones' lead. One stable header row (the sentence with the
 * destination picker), and under it two columns: left, how much more or
 * less you arrive with, on flaps, and right under them the verdict when a
 * line (the cushion, zero) is crossed; right, the lowest point up to the
 * destination, before → after. Before anything is tried it shows where the
 * plan already stands and invites a change.
 */
export const DifferenceBand = ({ model, onStopChange }: { model: SimulationModel; onStopChange: (stop: Stop) => void }) => {
    const { stops, stopIndex, destinationLabel, difference, hasChanges, baseAtDestination, simAtDestination, lowest, cushion, currencySymbol } = model;
    const narrow = useWindowWidth() < 360;
    const word = difference > 0 ? "más" : "menos";
    const verdict = lowVerdict(lowest.base, lowest.sim, cushion, currencySymbol);
    const crossing = verdict.tone !== "plain";
    const moved = lowest.base.longLabel !== lowest.sim.longLabel;

    // The crossing first: it is the answer. Whole euros, as on screen.
    const announcement = hasChanges
        ? [
              crossing && verdict.text,
              `Hasta ${destinationLabel}: ${difference === 0 ? "llegas con lo mismo" : `${spoken(Math.abs(difference), currencySymbol)} ${word}`}.`,
              `Tu punto más bajo pasa de ${spoken(lowest.base.balance, currencySymbol)} a ${spoken(lowest.sim.balance, currencySymbol)}.`,
              !crossing && verdict.text,
          ]
              .filter(Boolean)
              .join(" ")
              .replace(/ €/g, " euros")
        : `Sin cambios: hasta ${destinationLabel} llegas con ${spoken(baseAtDestination, currencySymbol)}; tu punto más bajo, ${spoken(lowest.base.balance, currencySymbol)}.`;

    return (
        <section aria-labelledby="band-title" className="flex flex-col gap-4 rounded-md bg-hall-50 px-5 py-5 md:px-7 md:py-6">
            <h2 id="band-title" className="sr-only">{hasChanges ? "Resultado de tus cambios" : "¿Y si…?"}</h2>
            <p aria-live="polite" className="sr-only">{announcement}</p>

            {/* The same row in both states, so the picker keeps its place and its focus. */}
            <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                <span className={phrase}>{hasChanges ? "Con estos cambios llegas a" : "¿Y si…? Prueba un cambio y mira qué pasa hasta"}</span>
                <DestinationPicker stops={stops} index={stopIndex} label={destinationLabel} onChange={onStopChange} announce={false} />
                {hasChanges && difference !== 0 && <span className={cn(phrase, "hidden sm:inline")}>con</span>}
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-5 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]">
                {/* ── Left: the destination ── */}
                <div className="flex min-w-0 flex-col gap-2">
                    {!hasChanges ? (
                        <>
                            <h3 className={caps}>Con tu plan llegas con</h3>
                            <p className="font-display text-[28px] font-semibold leading-none tabular-nums">{money(baseAtDestination, currencySymbol, 0)}</p>
                            <button
                                type="button"
                                onClick={startTrying}
                                className="inline-flex h-11 items-center self-start rounded-[3px] bg-board lg:hidden px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer sm:h-10"
                            >
                                Probar un cambio
                            </button>
                        </>
                    ) : difference === 0 ? (
                        // Nothing changes at the destination: the story is the dip, so a crossing leads.
                        crossing ? (
                            <>
                                <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
                                    <StatusPlate status={lowest.sim.status} />
                                    <span className={cn(display, verdict.tone === "good" ? "text-on-time" : "text-destructive")}>{verdict.text.replace(/\.$/, "")}</span>
                                </p>
                                <p className="text-[15px] text-hall-700">Llegas con lo mismo: {money(simAtDestination, currencySymbol, 0)}.</p>
                            </>
                        ) : (
                            <>
                                <p className={display}>Lo mismo</p>
                                <p className="text-[15px] text-hall-700">Llegas con {money(simAtDestination, currencySymbol, 0)}, como sin cambios.</p>
                            </>
                        )
                    ) : (
                        <>
                            <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
                                <FlapNumber
                                    value={money(Math.abs(difference), currencySymbol, 0)}
                                    label={`${spoken(Math.abs(difference), currencySymbol)} ${word}`}
                                    size={narrow ? "sm" : "lg"}
                                    tone="glyph"
                                />
                                <span
                                    aria-hidden
                                    className={cn(
                                        "pb-1 font-display text-[28px] font-bold uppercase leading-none tracking-[0.06em]",
                                        difference > 0 ? "text-on-time" : "text-board",
                                    )}
                                >
                                    {word}
                                </span>
                            </div>
                            {crossing && (
                                <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                    <StatusPlate status={lowest.sim.status} />
                                    <span className={cn("text-[18px] font-semibold", verdict.tone === "good" ? "text-on-time" : "text-destructive")}>
                                        {verdict.text}
                                    </span>
                                </p>
                            )}
                            <p className="text-[15px] text-hall-700">
                                Llegarías con{" "}
                                <b className={cn("font-semibold text-board", simAtDestination < 0 && "text-destructive")}>
                                    {money(simAtDestination, currencySymbol, 0)}
                                </b>{" "}
                                (ahora {money(baseAtDestination, currencySymbol, 0)}).
                            </p>
                        </>
                    )}
                </div>

                {/* ── Right: the lowest point up to the destination ── */}
                <div className="flex min-w-0 flex-col gap-1.5">
                    <h3 className={caps}>Tu punto más bajo hasta {destinationLabel}</h3>
                    {!hasChanges ? (
                        <p className="flex flex-wrap items-center gap-2">
                            <Figure low={lowest.base} size="after" plate currencySymbol={currencySymbol} />
                        </p>
                    ) : (
                        <p className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2.5">
                            <span className="inline-flex items-center gap-2">
                                <span className="w-12 text-[13px] text-hall-700 sm:sr-only">Antes</span>
                                <Figure low={lowest.base} size="before" plate={lowest.base.status !== lowest.sim.status} currencySymbol={currencySymbol} />
                            </span>
                            <span aria-hidden className="hidden text-hall-500 sm:inline">→</span>
                            <span className="inline-flex items-center gap-2">
                                <span className="w-12 text-[13px] text-hall-700 sm:sr-only">Ahora</span>
                                <Figure low={lowest.sim} size="after" plate currencySymbol={currencySymbol} />
                            </span>
                        </p>
                    )}
                    <p className="text-sm text-hall-700">
                        a final de {(hasChanges ? lowest.sim : lowest.base).longLabel}
                        {hasChanges && moved && ` (antes, ${lowest.base.longLabel})`}
                    </p>
                    {hasChanges && !crossing && <p className="text-[15px] font-semibold">{verdict.text}</p>}
                </div>
            </div>
        </section>
    );
};
