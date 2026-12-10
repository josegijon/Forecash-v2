import { useMemo } from "react";

import { FlapNumber } from "@/ui/components/board/FlapNumber";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { money, signedMoney, spokenMoney } from "@/ui/components/planning/money";
import { cn } from "@/ui/utils/cn";
import { buildSampleBoard } from "./sampleBoardData";

const figure = "font-display text-[17px] font-semibold tabular-nums whitespace-nowrap sm:text-[19px]";
const STATUS_NAME = { "on-time": "En hora", "below-cushion": "Bajo colchón", "no-funds": "Sin fondos" } as const;

/**
 * The hero's live example: a departures board built from the same pieces
 * as the app, with the figures of the "Ejemplo" scenario. The flaps flip
 * once on load, from zeros to the destination balance.
 */
export const SampleBoard = () => {
    const { rows, destination } = useMemo(() => buildSampleBoard(), []);
    const value = money(destination.balance, "€", 0);

    return (
        <figure aria-label="Ejemplo de lo que ves en Forecash" className="rounded-md bg-board px-4 pt-4 sm:px-5 pb-3 text-board-glyph shadow-[0_24px_48px_-24px_rgb(22_22_22/0.45)] md:px-6">
            <div className="flex items-center justify-between gap-3">
                <span className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-board-muted">
                    Con este plan llegas a <span className="text-board-glyph">{destination.label}</span> con
                </span>
                <span className="rounded-[2px] border border-signal/60 px-1.5 py-0.5 font-display text-xs font-bold uppercase tracking-[0.16em] text-signal">
                    Ejemplo
                </span>
            </div>

            <FlapNumber
                value={value}
                from={value.replace(/\d/g, "0")}
                label={`${spokenMoney(destination.balance, "€")} en ${destination.label}`}
                surface="board"
                className="mt-3"
            />

            <table className="mt-4 w-full border-collapse">
                <caption className="sr-only">Los próximos meses del ejemplo</caption>
                <thead>
                    <tr className="text-right font-display text-xs font-semibold uppercase tracking-[0.12em] text-board-muted">
                        <th scope="col" className="py-1.5 text-left">Mes</th>
                        <th scope="col" className="py-1.5">Margen</th>
                        <th scope="col" className="py-1.5">Saldo</th>
                        <th scope="col" className="py-1.5"><span className="sr-only">Estado</span></th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.key} className="border-t border-board-line">
                            <th scope="row" className="py-2 text-left font-display text-[17px] font-semibold tracking-[0.04em] whitespace-nowrap sm:text-[19px]">{r.label}</th>
                            <td className={cn(figure, "py-2 pl-3 text-right", r.margin < 0 && "text-no-funds-on-board")}>
                                {signedMoney(r.margin, "€", 0)}
                            </td>
                            <td className={cn(figure, "py-2 pl-3 text-right")}>{money(r.balance, "€", 0)}</td>
                            <td className="py-2 pl-3 text-right">
                                <StatusPlate status={r.status} className="hidden sm:inline-block" />
                                <span
                                    role="img"
                                    aria-label={STATUS_NAME[r.status]}
                                    className={cn(
                                        "inline-block h-3 w-3 rounded-[2px] sm:hidden",
                                        r.status === "on-time" ? "bg-on-time" : r.status === "below-cushion" ? "bg-signal" : "bg-destructive",
                                    )}
                                />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </figure>
    );
};
