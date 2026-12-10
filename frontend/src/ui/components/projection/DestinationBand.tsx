import { Link, useParams } from "react-router";

import { FlapNumber } from "@/ui/components/board/FlapNumber";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { STALE_AFTER_DAYS, ago, daysSince } from "@/ui/components/planning/balanceAge";
import { euros, money } from "@/ui/components/planning/money";
import { useWindowWidth } from "@/ui/hooks/useWindowWidth";
import { cn } from "@/ui/utils/cn";
import { DestinationPicker } from "./DestinationPicker";
import { projectionVerdict } from "./projectionVerdict";
import type { ProjectionModel, Stop } from "./useProjectionModel";

interface DestinationBandProps {
    model: ProjectionModel;
    onStopChange: (stop: Stop) => void;
}

const phrase = "font-display text-[15px] font-semibold uppercase tracking-[0.12em] text-hall-700";
const caps = "font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700";

/** Whole euros, as the screen shows them: "8.585 euros". */
const spoken = (n: number, symbol: string) => `${n < 0 ? "menos " : ""}${euros(n, 0)} ${symbol === "€" ? "euros" : symbol}`;

const VERDICT_TONE = { "on-time": "text-on-time", "below-cushion": "text-board", "no-funds": "text-destructive" } as const;

/** The capital goal in one sentence, never repeating the month the picker already shows. */
const goalSentence = (model: ProjectionModel) => {
    const { goal, destination, currencySymbol } = model;
    if (!goal) return null;
    if (goal.alreadyThere) return { text: "Ya lo tienes.", reached: true };
    if (goal.reachedAt) {
        if (goal.reachedAt.key !== destination.key) return { text: `Lo alcanzas en ${goal.reachedAt.longLabel}.`, reached: true };
        const extra = destination.balance - goal.amount;
        return { text: extra > 0 ? `Lo alcanzas aquí, con ${money(extra, currencySymbol, 0)} de más.` : "Lo alcanzas aquí.", reached: true };
    }
    return {
        text: `Te faltan ${money(goal.shortBy, currencySymbol, 0)}.`,
        detail: goal.reachedLater ? `Lo alcanzas en ${goal.reachedLater}.` : undefined,
        reached: false,
    };
};

/**
 * Proyección's lead: where this plan takes you. The destination month in
 * the sentence is the horizon picker; the balance you arrive with sits on
 * flaps, and right under them the answer: when the plan crosses the
 * cushion or zero and when it comes back, or that it never does. Beside
 * it, the lowest point up to the destination and the capital goal.
 */
export const DestinationBand = ({ model, onStopChange }: DestinationBandProps) => {
    const { destination, lowest, goal, currencySymbol, stops, stopIndex, balanceDate } = model;
    const { id } = useParams();
    const narrow = useWindowWidth() < 360;
    const verdict = projectionVerdict(model);
    const goalLine = goalSentence(model);

    const days = balanceDate ? daysSince(balanceDate) : null;
    const stale = days !== null && days > STALE_AFTER_DAYS;

    const announcement = [
        verdict.text,
        `Hasta ${destination.longLabel} llegas con ${spoken(destination.balance, currencySymbol)}.`,
        `Tu punto más bajo, ${spoken(lowest.balance, currencySymbol)}, a final de ${lowest.longLabel}.`,
        goalLine && `Tu objetivo: ${goalLine.text.charAt(0).toLowerCase()}${goalLine.text.slice(1)}`,
    ]
        .filter(Boolean)
        .join(" ")
        .replace(/ €/g, " euros");

    return (
        <section aria-labelledby="destination-title" className="flex flex-col gap-4 rounded-md bg-hall-50 px-5 py-5 md:px-7 md:py-6">
            <h2 id="destination-title" className="sr-only">Hasta dónde te lleva tu plan</h2>
            <p aria-live="polite" className="sr-only">{announcement}</p>

            <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                <span className={phrase}>Con este plan llegas a</span>
                <DestinationPicker stops={stops} index={stopIndex} label={destination.longLabel} onChange={onStopChange} announce={false} />
                <span className={cn(phrase, "hidden sm:inline")}>con</span>
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-5 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]">
                {/* ── Left: what you arrive with, and the answer ── */}
                <div className="flex min-w-0 flex-col gap-3">
                    <FlapNumber
                        value={money(destination.balance, currencySymbol, 0)}
                        label={`Saldo en ${destination.longLabel}: ${spoken(destination.balance, currencySymbol)}`}
                        size={narrow ? "sm" : "lg"}
                        tone={destination.balance < 0 ? "no-funds" : "glyph"}
                    />
                    {/* One sentence led by its plate, wrapping as text. */}
                    <p className={cn("max-w-[44ch] text-[18px] font-semibold leading-snug", VERDICT_TONE[verdict.status])}>
                        <StatusPlate status={verdict.status} className="mr-2.5 align-[2px]" />
                        {verdict.text}
                    </p>
                    {stale && days !== null && (
                        <p className="text-[15px] text-hall-700">
                            Calculado con el saldo que anotaste {ago(days)}.{" "}
                            <Link
                                to={`/escenario/${id}/planificacion`}
                                className="font-semibold text-board underline underline-offset-4 hover:no-underline"
                            >
                                Actualizarlo en Planificación
                            </Link>
                        </p>
                    )}
                </div>

                {/* ── Right: the lowest point and the goal ── */}
                <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:flex-wrap sm:gap-x-12 xl:flex-col xl:flex-nowrap">
                    <div className="flex flex-col gap-1.5">
                        <h3 className={caps}>Tu punto más bajo hasta {destination.longLabel}</h3>
                        <p className="flex flex-wrap items-center gap-2.5">
                            <span className={cn("font-display text-[28px] font-semibold leading-none tabular-nums whitespace-nowrap", lowest.balance < 0 && "text-destructive")}>
                                {money(lowest.balance, currencySymbol, 0)}
                            </span>
                            <StatusPlate status={lowest.status} />
                        </p>
                        <p className="text-sm text-hall-700">a final de {lowest.longLabel}</p>
                    </div>

                    {goal && goalLine && (
                        <div className="flex flex-col gap-1.5">
                            <h3 className={caps}>Tu objetivo de {money(goal.amount, currencySymbol, 0)}</h3>
                            <p className={cn("text-[18px] font-semibold", goalLine.reached && "text-on-time")}>{goalLine.text}</p>
                            {goalLine.detail && <p className="text-sm text-hall-700">{goalLine.detail}</p>}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};
