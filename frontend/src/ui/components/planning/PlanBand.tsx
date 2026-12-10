import { ChevronLeft, ChevronRight } from "lucide-react";

import { useScenarioStore, usePlanningStore } from "@/store";
import { FlapNumber } from "@/ui/components/board/FlapNumber";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { cn } from "@/ui/utils/cn";
import { MONTH_NAMES, type LowestPoint } from "./usePlanningModel";
import { money, signedMoney, spokenMoney } from "./money";
import { StartingBalance } from "./StartingBalance";

interface PlanBandProps {
    scenarioId: string;
    /** First run, no balance written down yet: ask for it before anything else. */
    needsBalance: boolean;
    /** No items yet: the band points at the items panel instead of a zero margin. */
    isEmpty: boolean;
    income: number;
    expenses: number;
    margin: number;
    lowest: LowestPoint;
    cushion: number;
    /** The picker is on a month other than the current one. */
    isBrowsing: boolean;
    /** End balance of the browsed month, when it lies ahead. */
    browsedBalance?: number;
    currencySymbol: string;
}

const Label = ({ children }: { children: React.ReactNode }) => (
    <span className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700">
        {children}
    </span>
);

/**
 * The top band: the lowest balance of the next 12 months on large flaps
 * (the answer to "¿llego?"), and beside it the browsed month in plain
 * figures: what comes in, what goes out, what is left. On first run it is the two-step start instead:
 * today's balance, then the first items.
 */
export const PlanBand = ({
    scenarioId, needsBalance, isEmpty, income, expenses, margin, lowest, cushion, isBrowsing, browsedBalance, currencySymbol,
}: PlanBandProps) => {
    const setInitialBalance = useScenarioStore((s) => s.setInitialBalance);
    const { activeMonth, activeYear, goBack, goForward, goToToday } = usePlanningStore();

    const monthName = MONTH_NAMES[activeMonth];

    if (needsBalance) {
        return (
            <section aria-label="Punto de partida" className="rounded-md bg-hall-50 px-5 py-6 md:px-7 md:py-7">
                <StartingBalance currencySymbol={currencySymbol} onSubmit={(v) => setInitialBalance(scenarioId, v)} />
            </section>
        );
    }

    if (isEmpty) {
        return (
            <section aria-label="Primeros pasos" className="rounded-md bg-hall-50 px-5 py-5 md:px-7 md:py-6">
                <h2 className="font-display text-[24px] font-bold uppercase tracking-[0.04em]">Ahora, tus partidas</h2>
                <p className="mt-1 max-w-[60ch] text-[15px] text-hall-700">
                    Añade tu ingreso principal y tu gasto más grande. Con esos dos ya ves cómo salen los próximos meses.
                </p>
            </section>
        );
    }

    const cushionLine =
        lowest.status === "no-funds"
            ? "Ese mes te quedas sin fondos."
            : lowest.status === "below-cushion"
                ? `Por debajo de tu colchón de ${money(cushion, currencySymbol, 0)}.`
                : cushion > 0
                    ? "Ningún mes bajas de tu colchón."
                    : "Ningún mes acabas en negativo.";

    return (
        <section aria-label="Resumen del plan" className="rounded-md bg-hall-50 px-5 py-5 md:px-7 md:py-6">
            <div className="flex flex-wrap items-start gap-x-12 gap-y-6">
                {/* The lead figure answers "¿llego?": the lowest month-end balance ahead. */}
                <div className="flex flex-col gap-2">
                    <Label>Tu punto más bajo en 12 meses</Label>
                    <FlapNumber
                        value={money(lowest.balance, currencySymbol, 0)}
                        label={`Tu punto más bajo en los próximos 12 meses: ${spokenMoney(lowest.balance, currencySymbol)}, a final de ${lowest.monthLabel}`}
                        tone={lowest.balance < 0 ? "no-funds" : "glyph"}
                    />
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[15px] text-hall-700">
                        <span>a final de {lowest.monthLabel}</span>
                        <StatusPlate status={lowest.status} />
                    </div>
                    <p className="text-[15px] text-hall-700">{cushionLine}</p>
                </div>

                {/* The browsed month, in plain figures: what comes in, goes out and is left. */}
                {/* Fixed width on wide screens, so the chevrons don't move as the figures change. */}
                <div className="flex min-w-0 flex-col gap-3 xl:ml-auto xl:w-[27rem]">
                    {/* Arrow keys browse months while focus is in the picker. */}
                    <div
                        role="group"
                        aria-label="Mes que estás viendo"
                        onKeyDown={(e) => {
                            if (e.key === "ArrowLeft") { e.preventDefault(); goBack(); }
                            if (e.key === "ArrowRight") { e.preventDefault(); goForward(); }
                        }}
                        className="flex flex-wrap items-center gap-x-1 gap-y-1"
                    >
                        <span className="mr-1 font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700">
                            Mes a mes
                        </span>
                        <button
                            type="button"
                            onClick={goBack}
                            aria-label="Mes anterior"
                            className="grid h-11 w-11 place-items-center lg:h-10 lg:w-10 rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                        >
                            <ChevronLeft size={20} aria-hidden />
                        </button>
                        {/* Fixed width, so the next-month chevron stays put while browsing. */}
                        <span
                            aria-live="polite"
                            className={cn(
                                "min-w-[15ch] rounded-[3px] px-1.5 py-0.5 text-center font-display text-[15px] font-bold uppercase tracking-[0.12em] text-board",
                                isBrowsing && "bg-signal",
                            )}
                        >
                            {monthName} {activeYear}
                        </span>
                        <button
                            type="button"
                            onClick={goForward}
                            aria-label="Mes siguiente"
                            className="grid h-11 w-11 place-items-center lg:h-10 lg:w-10 rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                        >
                            <ChevronRight size={20} aria-hidden />
                        </button>
                        {/* On wide screens it always takes its room, so nothing shifts when it appears. */}
                        <button
                            type="button"
                            onClick={goToToday}
                            tabIndex={isBrowsing ? undefined : -1}
                            aria-hidden={!isBrowsing || undefined}
                            className={cn(
                                "ml-1 h-11 rounded-[3px] lg:h-10 px-1.5 text-sm font-semibold text-hall-700 underline underline-offset-4 hover:text-board cursor-pointer",
                                !isBrowsing && "hidden xl:inline xl:invisible",
                            )}
                        >
                            Volver a hoy
                        </button>
                    </div>

                    <dl className="flex flex-wrap gap-x-8 gap-y-3">
                        <div className="flex flex-col gap-1">
                            <dt><Label>Entra</Label></dt>
                            <dd className="font-display text-[28px] font-semibold leading-none">{money(income, currencySymbol, 0)}</dd>
                        </div>
                        <div className="flex flex-col gap-1">
                            <dt><Label>Sale</Label></dt>
                            <dd className="font-display text-[28px] font-semibold leading-none">{money(expenses, currencySymbol, 0)}</dd>
                        </div>
                        <div className="flex flex-col gap-1">
                            <dt><Label>Te sobra</Label></dt>
                            {/* A negative month is not a broke month: no red here, the board says how it leaves. */}
                            <dd
                                aria-label={spokenMoney(margin, currencySymbol)}
                                className={cn("font-display text-[28px] font-semibold leading-none", margin > 0 && "text-on-time")}
                            >
                                {signedMoney(margin, currencySymbol, 0)}
                            </dd>
                        </div>
                    </dl>
                    {margin < 0 && browsedBalance !== undefined && (
                        <p className="max-w-[44ch] text-[15px] text-hall-700">
                            Este mes sale más de lo que entra; a final de {monthName} tu saldo
                            {browsedBalance < 0 ? " queda en " : " sigue en "}
                            <b className={cn("font-semibold text-board", browsedBalance < 0 && "text-destructive")}>
                                {money(browsedBalance, currencySymbol, 0)}
                            </b>.
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
};
