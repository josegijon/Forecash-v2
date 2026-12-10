import { ChevronLeft, ChevronRight } from "lucide-react";

import { useScenarioStore, usePlanningStore } from "@/store";
import { FlapNumber } from "@/ui/components/board/FlapNumber";
import { cn } from "@/ui/utils/cn";
import { MONTH_NAMES } from "./usePlanningModel";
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
    currencySymbol: string;
}

const Label = ({ children }: { children: React.ReactNode }) => (
    <span className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700">
        {children}
    </span>
);

/**
 * The top band: the browsed month's margin on large flaps and its breakdown
 * into income and expenses. On first run it is the two-step start instead:
 * today's balance, then the first items.
 */
export const PlanBand = ({ scenarioId, needsBalance, isEmpty, income, expenses, margin, currencySymbol }: PlanBandProps) => {
    const setInitialBalance = useScenarioStore((s) => s.setInitialBalance);
    const { activeMonth, activeYear, goBack, goForward, goToToday } = usePlanningStore();

    const now = new Date();
    const isCurrentMonth = activeMonth === now.getMonth() && activeYear === now.getFullYear();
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

    return (
        <section aria-label="Resumen del mes" className="rounded-md bg-hall-50 px-5 py-5 md:px-7 md:py-6">
            <div className="flex flex-wrap items-end gap-x-12 gap-y-4 md:gap-y-6">
                <div className="flex flex-col gap-2">
                    {/* The month in the label is the month picker: it says what the figure is and changes it. */}
                    <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                        <span className="font-display text-[15px] font-semibold uppercase tracking-[0.12em] text-hall-700">
                            Margen de
                        </span>
                        <button
                            type="button"
                            onClick={goBack}
                            aria-label="Mes anterior"
                            className="grid h-8 w-7 place-items-center rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                        >
                            <ChevronLeft size={18} aria-hidden />
                        </button>
                        <span
                            aria-live="polite"
                            className={cn(
                                "rounded-[3px] px-1.5 py-0.5 font-display text-[15px] font-bold uppercase tracking-[0.12em] text-board",
                                !isCurrentMonth && "bg-signal",
                            )}
                        >
                            {monthName} {activeYear}
                        </span>
                        <button
                            type="button"
                            onClick={goForward}
                            aria-label="Mes siguiente"
                            className="grid h-8 w-7 place-items-center rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                        >
                            <ChevronRight size={18} aria-hidden />
                        </button>
                        {!isCurrentMonth && (
                            <button
                                type="button"
                                onClick={goToToday}
                                className="ml-2 rounded-[3px] px-1 text-sm font-semibold text-hall-700 underline underline-offset-4 hover:text-board cursor-pointer"
                            >
                                Volver a hoy
                            </button>
                        )}
                    </div>
                    <FlapNumber
                        value={signedMoney(margin, currencySymbol)}
                        label={`Margen de ${monthName}: ${spokenMoney(margin, currencySymbol)}`}
                        tone={margin < 0 ? "no-funds" : "glyph"}
                    />
                </div>

                {income + expenses > 0 && (
                <dl className="flex gap-10 pb-1 xl:ml-auto">
                    <div className="flex flex-col gap-1">
                        <dt><Label>Ingresos</Label></dt>
                        <dd className="font-display text-[28px] font-semibold leading-none">{money(income, currencySymbol)}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                        <dt><Label>Gastos</Label></dt>
                        <dd className="font-display text-[28px] font-semibold leading-none">{money(expenses, currencySymbol)}</dd>
                    </div>
                </dl>
                )}
            </div>
        </section>
    );
};
