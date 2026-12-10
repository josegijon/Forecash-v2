import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";

import type { MonthStatus } from "@/ui/components/board/status";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { money, signedMoney } from "@/ui/components/planning/money";
import { cn } from "@/ui/utils/cn";
import type { ProjectionModel, ProjectionRow } from "./useProjectionModel";

const th = "py-2 font-display text-xs font-semibold uppercase tracking-[0.12em] text-board-muted";
const figure = "font-display text-[20px] font-semibold tabular-nums";

/** Up to this many months the board lists every month; beyond it, years fold. */
const FLAT_UP_TO = 12;

const SEVERITY: Record<MonthStatus, number> = { "on-time": 0, "below-cushion": 1, "no-funds": 2 };
const STATUS_NAME: Record<MonthStatus, string> = { "on-time": "En hora", "below-cushion": "Bajo colchón", "no-funds": "Sin fondos" };

/** Plate from 640px; below that a coloured mark with an accessible name. */
const StatusCell = ({ status }: { status: MonthStatus }) => (
    <td className="py-2.5 pl-4 text-right">
        <StatusPlate status={status} className="hidden sm:inline-block" />
        <span
            role="img"
            aria-label={STATUS_NAME[status]}
            className={cn(
                "inline-block h-3 w-3 rounded-[2px] sm:hidden",
                status === "on-time" ? "bg-on-time" : status === "below-cushion" ? "bg-signal" : "bg-destructive",
            )}
        />
    </td>
);

const MonthRow = ({ row, currencySymbol, nested }: { row: ProjectionRow; currencySymbol: string; nested?: boolean }) => (
    <tr className="border-t border-board-line">
        <th
            scope="row"
            className={cn(
                "py-2.5 pr-3 text-left font-display text-[20px] font-semibold tracking-[0.04em] whitespace-nowrap",
                nested && "pl-6",
            )}
        >
            <abbr title={row.longLabel} className="no-underline">{row.label}</abbr>
            {row.isCurrent && <span className="sr-only"> (este mes)</span>}
        </th>
        <td className={cn(figure, "hidden py-2.5 pl-4 text-right text-board-muted md:table-cell")}>{money(row.income, currencySymbol, 0)}</td>
        <td className={cn(figure, "hidden py-2.5 pl-4 text-right text-board-muted md:table-cell")}>{money(row.expenses, currencySymbol, 0)}</td>
        <td className={cn(figure, "py-2.5 pl-4 text-right", row.margin < 0 && "text-no-funds-on-board")}>
            {signedMoney(row.margin, currencySymbol, 0)}
        </td>
        <td className={cn(figure, "py-2.5 pl-4 text-right", row.balance < 0 && "text-no-funds-on-board")}>
            {money(row.balance, currencySymbol, 0)}
        </td>
        <td className="hidden max-w-[16rem] truncate py-2.5 pl-6 text-sm text-board-muted lg:table-cell">
            {row.note && (
                <>
                    {row.note.name}{" "}
                    {signedMoney(row.note.type === "expense" ? -row.note.amount : row.note.amount, currencySymbol, 0)}
                </>
            )}
        </td>
        <StatusCell status={row.status} />
    </tr>
);

interface YearGroup {
    year: number;
    rows: ProjectionRow[];
    income: number;
    expenses: number;
    margin: number;
    /** Balance at the end of the year's last month in the horizon. */
    balance: number;
    /** The worst status of any month in the year. */
    status: MonthStatus;
}

const groupByYear = (rows: ProjectionRow[]): YearGroup[] => {
    const groups: YearGroup[] = [];
    for (const r of rows) {
        let g = groups[groups.length - 1];
        if (!g || g.year !== r.year) {
            g = { year: r.year, rows: [], income: 0, expenses: 0, margin: 0, balance: 0, status: "on-time" };
            groups.push(g);
        }
        g.rows.push(r);
        g.income += r.income;
        g.expenses += r.expenses;
        g.margin += r.margin;
        g.balance = r.balance;
        if (SEVERITY[r.status] > SEVERITY[g.status]) g.status = r.status;
    }
    return groups;
};

/**
 * The departures board for the whole horizon: one row per month with what
 * comes in, what goes out, the month's margin, the balance it leaves with
 * and its status. The note says what makes a month different (a deposit,
 * a bonus, a yearly bill).
 *
 * Up to a year it lists every month, with a year line each January. Beyond
 * that, each year is one summary row that opens into its months; the next
 * twelve months and the year of the lowest point start open.
 */
export const LongBoard = ({ model }: { model: ProjectionModel }) => {
    const { rows, currencySymbol, initialBalance, lowest } = model;
    const folds = rows.length > FLAT_UP_TO + 1;
    const groups = groupByYear(rows);

    const [open, setOpen] = useState<Set<number>>(() => {
        const years = new Set(rows.slice(0, FLAT_UP_TO).map((r) => r.year));
        years.add(lowest.year);
        return years;
    });

    const toggle = (year: number) =>
        setOpen((prev) => {
            const next = new Set(prev);
            if (next.has(year)) next.delete(year);
            else next.add(year);
            return next;
        });

    return (
        <section aria-labelledby="long-board-title" className="rounded-md bg-board px-5 pt-5 pb-3 text-board-glyph md:px-6">
            <h2 id="long-board-title" className="mb-3 font-display text-2xl font-bold uppercase tracking-[0.08em] text-signal">
                Mes a mes
            </h2>

            <div className="-mx-5 overflow-x-auto px-5 md:-mx-6 md:px-6">
                <table className="w-full min-w-[320px] border-collapse">
                    <caption className="sr-only">
                        Ingresos, gastos, margen, saldo a fin de mes y estado de cada mes hasta {model.destination.longLabel}
                        {folds && ". Cada año se puede abrir para ver sus meses."}
                    </caption>
                    <thead>
                        <tr className="text-right">
                            <th scope="col" className={cn(th, "text-left")}>Mes</th>
                            <th scope="col" className={cn(th, "hidden md:table-cell")}>Ingresos</th>
                            <th scope="col" className={cn(th, "hidden md:table-cell")}>Gastos</th>
                            <th scope="col" className={th}>Margen</th>
                            <th scope="col" className={th}>Saldo</th>
                            <th scope="col" className={cn(th, "hidden lg:table-cell text-left pl-6")}>Qué pasa</th>
                            <th scope="col" className={th}><span className="sr-only sm:not-sr-only">Estado</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-t border-board-line">
                            <th scope="row" className="py-2.5 pr-3 text-left font-display text-[20px] font-semibold tracking-[0.04em] text-board-muted">
                                HOY
                            </th>
                            <td className="hidden md:table-cell" />
                            <td className="hidden md:table-cell" />
                            <td />
                            <td className={cn(figure, "py-2.5 text-right", initialBalance < 0 && "text-no-funds-on-board")}>
                                {money(initialBalance, currencySymbol, 0)}
                            </td>
                            <td className="hidden py-2.5 pl-6 text-sm text-board-muted lg:table-cell">Saldo de partida</td>
                            <td />
                        </tr>

                        {!folds &&
                            rows.map((row, i) => (
                                <Fragment key={row.key}>
                                    {row.month === 0 && i > 0 && (
                                        <tr>
                                            <th
                                                colSpan={7}
                                                scope="rowgroup"
                                                className="border-t border-board-line pt-4 pb-1 text-left font-display text-sm font-bold tracking-[0.16em] text-signal"
                                            >
                                                {row.year}
                                            </th>
                                        </tr>
                                    )}
                                    <MonthRow row={row} currencySymbol={currencySymbol} />
                                </Fragment>
                            ))}

                        {folds &&
                            groups.map((g) => {
                                const isOpen = open.has(g.year);
                                // A year with a single month in the horizon has nothing to fold.
                                if (g.rows.length === 1) {
                                    return (
                                        <Fragment key={g.year}>
                                            <tr>
                                                <th
                                                    colSpan={7}
                                                    scope="rowgroup"
                                                    className="border-t-2 border-board-line pt-3 pb-1 text-left font-display text-sm font-bold tracking-[0.16em] text-signal"
                                                >
                                                    {g.year}
                                                </th>
                                            </tr>
                                            <MonthRow row={g.rows[0]} currencySymbol={currencySymbol} />
                                        </Fragment>
                                    );
                                }
                                return (
                                    <Fragment key={g.year}>
                                        <tr className="border-t-2 border-board-line bg-board-line/40">
                                            <th scope="row" className="py-2 pr-3 text-left">
                                                <button
                                                    type="button"
                                                    onClick={() => toggle(g.year)}
                                                    aria-expanded={isOpen}
                                                    className="flex items-center gap-1.5 rounded-[3px] font-display text-[20px] font-bold tracking-[0.08em] text-signal whitespace-nowrap hover:text-board-glyph focus-visible:outline-signal cursor-pointer"
                                                >
                                                    <ChevronDown
                                                        size={18}
                                                        aria-hidden
                                                        className={cn("transition-transform", !isOpen && "-rotate-90")}
                                                    />
                                                    {g.year}
                                                    {g.rows.length < 12 && (
                                                        <span className="font-sans text-xs font-semibold tracking-normal text-board-muted">
                                                            {g.rows.length} {g.rows.length === 1 ? "mes" : "meses"}
                                                        </span>
                                                    )}
                                                </button>
                                            </th>
                                            <td className={cn(figure, "hidden py-2 pl-4 text-right text-board-muted md:table-cell")}>{money(g.income, currencySymbol, 0)}</td>
                                            <td className={cn(figure, "hidden py-2 pl-4 text-right text-board-muted md:table-cell")}>{money(g.expenses, currencySymbol, 0)}</td>
                                            <td className={cn(figure, "py-2 pl-4 text-right", g.margin < 0 && "text-no-funds-on-board")}>
                                                {signedMoney(g.margin, currencySymbol, 0)}
                                            </td>
                                            <td className={cn(figure, "py-2 pl-4 text-right", g.balance < 0 && "text-no-funds-on-board")}>
                                                {money(g.balance, currencySymbol, 0)}
                                            </td>
                                            <td className="hidden py-2 pl-6 text-sm text-board-muted lg:table-cell">
                                                {isOpen ? "" : `Saldo a fin de ${g.rows[g.rows.length - 1].longLabel.split(" de ")[0]}`}
                                            </td>
                                            <StatusCell status={g.status} />
                                        </tr>
                                        {isOpen && g.rows.map((row) => <MonthRow key={row.key} row={row} currencySymbol={currencySymbol} nested />)}
                                    </Fragment>
                                );
                            })}
                    </tbody>
                </table>
            </div>
        </section>
    );
};
