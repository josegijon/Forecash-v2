import { Link, useParams } from "react-router";
import { ArrowRight } from "lucide-react";

import { cn } from "@/ui/utils/cn";
import type { BoardRow, MonthStatus } from "./usePlanningModel";
import { money } from "./money";
import { BalanceOriginRow } from "./BalanceOriginRow";

const STATUS: Record<MonthStatus, { label: string; className: string }> = {
    "on-time": { label: "En hora", className: "bg-on-time text-board-glyph" },
    "below-cushion": { label: "Bajo colchón", className: "bg-signal text-board" },
    "no-funds": { label: "Sin fondos", className: "bg-destructive text-board-glyph" },
};

interface MonthsBoardProps {
    rows: BoardRow[];
    preview: { kind: "arrives" | "no-funds"; monthLabel: string; balance: number };
    currencySymbol: string;
    /** No items yet: the board shows its months, waiting for a plan. */
    isEmpty?: boolean;
    /** The trip's origin, shown as the first line ("HOY"). */
    origin?: { balance: number; balanceDate?: string; onChange: (value: number) => void };
}

/**
 * The departures board: the balance at the end of each coming month and
 * whether it leaves on time, below the cushion or without funds.
 */
export const MonthsBoard = ({ rows, preview, currencySymbol, isEmpty = false, origin }: MonthsBoardProps) => {
    const { id } = useParams();

    return (
        <section aria-labelledby="months-board-title" className="rounded-md bg-board px-5 pt-5 pb-4 text-board-glyph md:px-6">
            <div className="mb-3 flex items-baseline justify-between gap-4">
                <h2 id="months-board-title" className="font-display text-[22px] font-bold uppercase tracking-[0.06em] whitespace-nowrap text-signal sm:text-2xl sm:tracking-[0.08em]">
                    Próximos meses
                </h2>
                <span className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-right text-board-muted">
                    <span className="sm:hidden">A fin de mes</span><span className="hidden sm:inline">Saldo a fin de mes</span>
                </span>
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
                    {rows.map((row) => {
                        const status = STATUS[row.status];
                        return (
                            <tr key={row.key} className="border-t border-board-line">
                                <th
                                    scope="row"
                                    className="w-24 py-2.5 pr-3 text-left font-display text-[22px] font-semibold tracking-[0.04em] md:w-32"
                                >
                                    <abbr title={row.longLabel} className="no-underline">{row.label}</abbr>
                                    {row.isCurrent && <span className="sr-only"> (este mes)</span>}
                                </th>
                                <td className="py-2.5 pr-3">
                                    <span className={cn(
                                        "font-display text-[22px] font-semibold",
                                        row.balance < 0 && "text-no-funds-on-board",
                                        isEmpty && "text-board-muted",
                                    )}>
                                        {isEmpty ? "—" : money(row.balance, currencySymbol, 0)}
                                    </span>
                                    {row.note && (
                                        <span className="ml-3 hidden text-sm text-board-muted sm:inline">{row.note}</span>
                                    )}
                                </td>
                                <td className="py-2.5 text-right">
                                    {isEmpty ? (
                                        <span className="font-display text-sm font-bold uppercase tracking-[0.1em] text-board-muted">Sin plan</span>
                                    ) : (
                                    <span className={cn(
                                        "inline-block rounded-[3px] px-2.5 py-1 font-display text-sm font-bold uppercase tracking-[0.1em] whitespace-nowrap",
                                        status.className,
                                    )}>
                                        {status.label}
                                    </span>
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
            )}
        </section>
    );
};
