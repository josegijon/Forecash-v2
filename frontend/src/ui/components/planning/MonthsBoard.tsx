import { Link, useParams } from "react-router";
import { ArrowRight } from "lucide-react";

import { cn } from "@/ui/utils/cn";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import type { BoardRow } from "./usePlanningModel";
import { money } from "./money";
import { BalanceOriginRow } from "./BalanceOriginRow";
import { focusCushionField } from "./cushionField";


interface MonthsBoardProps {
    rows: BoardRow[];
    preview: { kind: "arrives" | "no-funds"; monthLabel: string; balance: number };
    currencySymbol: string;
    /** No items yet: the board shows its months, waiting for a plan. */
    isEmpty?: boolean;
    /** The line every month is measured against; 0 when not set. */
    cushion?: number;
    /** The row of the month being browsed in the band above, marked in signal. */
    highlightKey?: string;
    /** The trip's origin, shown as the first line ("HOY"). */
    origin?: { balance: number; balanceDate?: string; onChange: (value: number) => void };
}

/**
 * The departures board: the balance at the end of each coming month and
 * whether it leaves on time, below the cushion or without funds.
 */
export const MonthsBoard = ({ rows, preview, currencySymbol, isEmpty = false, cushion = 0, highlightKey, origin }: MonthsBoardProps) => {
    const { id } = useParams();

    return (
        <section aria-labelledby="months-board-title" className="rounded-md bg-board px-5 pt-5 pb-4 text-board-glyph md:px-6">
            <div className="mb-3 flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-4">
                    <h2 id="months-board-title" className="font-display text-[22px] font-bold uppercase tracking-[0.06em] whitespace-nowrap text-signal sm:text-2xl sm:tracking-[0.08em]">
                        Próximos meses
                    </h2>
                    <span className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-right text-board-muted">
                        <span className="sm:hidden">A fin de mes</span><span className="hidden sm:inline">Saldo a fin de mes</span>
                    </span>
                </div>
                {/* The cushion is the line every departure is measured against: it lives on the board. */}
                {!isEmpty && (
                    <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-board-muted">
                        {cushion > 0 ? (
                            <span>Tu colchón: <b className="font-semibold text-board-glyph">{money(cushion, currencySymbol, 0)}</b></span>
                        ) : (
                            <span>Sin colchón definido</span>
                        )}
                        <button
                            type="button"
                            onClick={focusCushionField}
                            className="font-semibold text-board-glyph underline decoration-board-muted underline-offset-4 hover:decoration-signal cursor-pointer focus-visible:outline-signal"
                        >
                            {cushion > 0 ? "Cambiar colchón" : "Definir colchón"}
                        </button>
                    </p>
                )}
            </div>

            <table className="w-full border-collapse">
                <caption className="sr-only">Saldo de hoy y saldo previsto a fin de cada mes, con su estado</caption>
                <thead className="sr-only">
                    <tr><th scope="col">Mes</th><th scope="col">Saldo</th><th scope="col">Estado</th></tr>
                </thead>
                <tbody>
                    {origin && (
                    <BalanceOriginRow
                        balance={origin.balance}
                        balanceDate={origin.balanceDate}
                        currencySymbol={currencySymbol}
                        onChange={origin.onChange}
                    />
                    )}
                    {/* No plan yet: no rows of dashes, just the message below. */}
                    {!isEmpty && rows.map((row) => {
                        const highlighted = row.key === highlightKey;
                        return (
                            <tr
                                key={row.key}
                                aria-current={highlighted ? "date" : undefined}
                                className={cn(
                                    "border-t border-board-line",
                                    highlighted && "bg-board-line/60 shadow-[inset_3px_0_0_var(--color-signal)]",
                                )}
                            >
                                <th
                                    scope="row"
                                    className={cn(
                                        "w-24 py-2.5 pr-3 text-left align-top font-display text-[22px] font-semibold tracking-[0.04em] md:w-32",
                                        highlighted && "pl-3 text-signal",
                                    )}
                                >
                                    <abbr title={row.longLabel} className="no-underline">{row.label}</abbr>
                                    {row.isCurrent && <span className="sr-only"> (este mes)</span>}
                                </th>
                                <td className="py-2.5 pr-3 align-top">
                                    <span className={cn(
                                        "font-display text-[22px] font-semibold",
                                        row.balance < 0 && "text-no-funds-on-board",
                                        isEmpty && "text-board-muted",
                                    )}>
                                        {isEmpty ? "—" : money(row.balance, currencySymbol, 0)}
                                    </span>
                                    {/* What explains a dip: beside the balance, or under it on narrow screens. */}
                                    {row.note && (
                                        <span className="block text-[13px] leading-snug text-board-muted sm:ml-3 sm:inline sm:text-sm">{row.note}</span>
                                    )}
                                </td>
                                <td className="py-2.5 text-right align-top">
                                    {isEmpty ? (
                                        <span className="font-display text-sm font-bold uppercase tracking-[0.1em] text-board-muted">Sin plan</span>
                                    ) : (
                                    <StatusPlate status={row.status} />
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {isEmpty ? (
                <p className="mt-2 border-t border-board-line pt-3 text-[15px] text-board-muted">
                    Cuando añadas tus partidas, aquí verás cómo sale cada mes y hasta dónde llegas.
                </p>
            ) : (
            <>
            <p className="mt-2 border-t border-board-line pt-3 text-[13px] leading-relaxed text-board-muted">
                <b className="font-semibold text-board-glyph">En hora</b>: por encima de tu colchón ·{" "}
                <b className="font-semibold text-board-glyph">Bajo colchón</b>: queda dinero, pero menos del colchón ·{" "}
                <b className="font-semibold text-board-glyph">Sin fondos</b>: saldo negativo
            </p>
            <Link
                to={`/escenario/${id}/proyeccion`}
                className="group mt-2 flex items-center justify-between gap-3 border-t border-board-line pt-3 text-[15px] text-board-muted hover:text-board-glyph focus-visible:outline-signal"
            >
                <span>
                    {preview.kind === "no-funds" ? (
                        <>Con este plan te quedas sin fondos en {preview.monthLabel}: <b className="font-semibold text-no-funds-on-board">{money(preview.balance, currencySymbol, 0)}</b></>
                    ) : (
                        <>Con este plan llegas a {preview.monthLabel} con <b className="font-semibold text-signal">{money(preview.balance, currencySymbol, 0)}</b></>
                    )}
                </span>
                <span className="flex shrink-0 items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-[0.1em] text-board-glyph">
                    Ver proyección
                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                </span>
            </Link>
            </>
            )}
        </section>
    );
};
