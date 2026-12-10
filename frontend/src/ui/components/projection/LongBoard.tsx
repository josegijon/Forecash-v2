import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";

import { parseISODate } from "@core";

import { MONTH_NAMES, type MonthStatus } from "@/ui/components/board/status";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { STALE_AFTER_DAYS, ago, daysSince } from "@/ui/components/planning/balanceAge";
import { money, signedMoney } from "@/ui/components/planning/money";
import { cn } from "@/ui/utils/cn";
import type { ProjectionModel, ProjectionRow } from "./useProjectionModel";

const th = "py-2 font-display text-xs font-semibold uppercase tracking-[0.12em] text-board-muted";
const figure = "font-display text-[18px] font-semibold tabular-nums whitespace-nowrap sm:text-[20px]";
/** The margin column steps aside below 400px, so month, balance and status fit a phone. */
const marginCol = "max-[399px]:hidden";
/** "Qué pasa" as a second line under the month, below 1024px where its column is hidden. */
const noteLine = "block max-w-[11rem] whitespace-normal font-sans text-[13px] font-normal leading-snug tracking-normal text-board-muted lg:hidden";

/** Up to this many months the board lists every month; beyond it, years fold. */
const FLAT_UP_TO = 12;

const SEVERITY: Record<MonthStatus, number> = { "on-time": 0, "below-cushion": 1, "no-funds": 2 };
const STATUS_NAME: Record<MonthStatus, string> = { "on-time": "En hora", "below-cushion": "Bajo colchón", "no-funds": "Sin fondos" };

/**
 * Plate from 640px; below that a coloured mark with an accessible name.
 * On time is the usual case, so it is outlined: the filled plates are the
 * exceptions and stand out. `prefix` names what the status is of ("Peor mes").
 */
const StatusCell = ({ status, prefix }: { status: MonthStatus; prefix?: string }) => {
    const name = prefix ? `${prefix}: ${STATUS_NAME[status].toLowerCase()}` : STATUS_NAME[status];
    return (
        <td className="py-2.5 pl-3 text-right sm:pl-4">
            {status === "on-time" ? (
                <span className="hidden rounded-[3px] border border-on-time px-2.5 py-[3px] font-display text-sm font-bold uppercase tracking-[0.1em] whitespace-nowrap text-board-muted sm:inline-block">
                    {prefix && <span className="sr-only">{prefix}: </span>}
                    En hora
                </span>
            ) : (
                <span className="hidden sm:inline-block">
                    {prefix && <span className="sr-only">{prefix}: </span>}
                    <StatusPlate status={status} />
                </span>
            )}
            <span
                role="img"
                aria-label={name}
                className={cn(
                    "inline-block h-3 w-3 rounded-[2px] sm:hidden",
                    status === "on-time" ? "border-2 border-on-time" : status === "below-cushion" ? "bg-signal" : "bg-destructive",
                )}
            />
        </td>
    );
};

const noteText = (row: ProjectionRow, currencySymbol: string) =>
    row.note
        ? `${row.note.name} ${signedMoney(row.note.type === "expense" ? -row.note.amount : row.note.amount, currencySymbol, 0)}`
        : undefined;

/** A short tag after the month: the lowest point, or the month the goal is reached. */
const Tag = ({ kind }: { kind: "lowest" | "goal" }) =>
    kind === "lowest" ? (
        <span className="ml-2 align-[2px] font-display text-xs font-bold uppercase tracking-[0.12em] text-signal">Más bajo</span>
    ) : (
        <span className="ml-2 inline-block rounded-[2px] bg-on-time px-1.5 py-px align-[2px] font-display text-xs font-bold uppercase tracking-[0.12em] text-board-glyph">
            Objetivo
        </span>
    );

interface MonthRowProps {
    row: ProjectionRow;
    currencySymbol: string;
    nested?: boolean;
    tag?: "lowest" | "goal";
}

const MonthRow = ({ row, currencySymbol, nested, tag }: MonthRowProps) => {
    const note = noteText(row, currencySymbol);
    return (
    <tr className={cn("border-t border-board-line", tag === "lowest" && "bg-signal/[0.08]")}>
        <th
            scope="row"
            className={cn(
                "py-2.5 pr-3 text-left font-display text-[18px] font-semibold tracking-[0.04em] whitespace-nowrap sm:text-[20px]",
                nested && "pl-4 sm:pl-6",
            )}
        >
            <abbr title={row.longLabel} className="no-underline">{row.label}</abbr>
            {row.isCurrent && <span className="sr-only"> (este mes)</span>}
            {tag && <Tag kind={tag} />}
            {note && <span className={noteLine}>{note}</span>}
        </th>
        <td className={cn(figure, "hidden py-2.5 pl-4 text-right text-board-muted md:table-cell")}>{money(row.income, currencySymbol, 0)}</td>
        <td className={cn(figure, "hidden py-2.5 pl-4 text-right text-board-muted md:table-cell")}>{money(row.expenses, currencySymbol, 0)}</td>
        {/* A month that loses money is not a broke month: only a balance below zero is red. */}
        <td className={cn(figure, marginCol, "py-2.5 pl-4 text-right")}>
            {signedMoney(row.margin, currencySymbol, 0)}
        </td>
        <td className={cn(figure, "py-2.5 pl-3 text-right sm:pl-4", row.balance < 0 && "text-no-funds-on-board")}>
            {money(row.balance, currencySymbol, 0)}
        </td>
        <td className="hidden max-w-[16rem] truncate py-2.5 pl-6 text-sm text-board-muted lg:table-cell">{note}</td>
        <StatusCell status={row.status} />
    </tr>
    );
};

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

/** What the year's worst months were, for its summary row: "Bajo colchón en marzo y abril". */
const worstNote = (g: YearGroup) => {
    if (g.status === "on-time") return undefined;
    const hit = g.rows.filter((r) => r.status === g.status).map((r) => MONTH_NAMES[r.month]);
    const what = g.status === "no-funds" ? "Sin fondos" : "Bajo colchón";
    if (hit.length === 1) return `${what} en ${hit[0]}`;
    if (hit.length <= 3) return `${what} en ${hit.slice(0, -1).join(", ")} y ${hit[hit.length - 1]}`;
    return `${what} ${hit.length} meses, desde ${hit[0]}`;
};

/** "Anotado el 10 de diciembre" (with the year when it is not this one). */
const notedOn = (iso: string) => {
    const { year, month, day } = parseISODate(iso);
    return `Anotado el ${day} de ${MONTH_NAMES[month]}${year !== new Date().getFullYear() ? ` de ${year}` : ""}`;
};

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
    const { rows, currencySymbol, initialBalance, lowest, goal, balanceDate } = model;
    const folds = rows.length > FLAT_UP_TO + 1;
    const groups = groupByYear(rows);
    const goalRow = goal?.reachedAt;
    const tagFor = (r: ProjectionRow) => (r.key === lowest.key ? "lowest" : r.key === goalRow?.key ? "goal" : undefined);

    const days = balanceDate ? daysSince(balanceDate) : null;
    const stale = days !== null && days > STALE_AFTER_DAYS;
    const origin = days === null || !balanceDate ? "Saldo de partida" : stale ? `Anotado ${ago(days)}` : notedOn(balanceDate);

    // The next twelve months, the year of the lowest point and the goal's year start open.
    const [open, setOpen] = useState<Set<number>>(() => {
        const years = new Set(rows.slice(0, FLAT_UP_TO).map((r) => r.year));
        years.add(lowest.year);
        if (goalRow) years.add(goalRow.year);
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

            {/* relative: keeps the sr-only header inside the scroll box, so it never widens the page. */}
            <div className="relative -mx-5 overflow-x-auto px-5 md:-mx-6 md:px-6">
                <table className="w-full border-collapse">
                    <caption className="sr-only">
                        Ingresos, gastos, margen, saldo a fin de mes y estado de cada mes hasta {model.destination.longLabel}
                        {folds && ". Cada año muestra su saldo a fin de año y su peor mes, y se puede abrir para ver sus meses."}
                    </caption>
                    <thead>
                        <tr className="text-right">
                            <th scope="col" className={cn(th, "text-left")}>Mes</th>
                            <th scope="col" className={cn(th, "hidden md:table-cell")}>Ingresos</th>
                            <th scope="col" className={cn(th, "hidden md:table-cell")}>Gastos</th>
                            <th scope="col" className={cn(th, marginCol)}>Margen</th>
                            <th scope="col" className={cn(th, "pl-3")}>Saldo</th>
                            <th scope="col" className={cn(th, "hidden lg:table-cell text-left pl-6")}>Qué pasa</th>
                            <th scope="col" className={th}><span className="sr-only sm:not-sr-only">Estado</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-t border-board-line">
                            <th scope="row" className="py-2.5 pr-3 text-left font-display text-[18px] font-semibold tracking-[0.04em] text-board-muted sm:text-[20px]">
                                HOY
                                <span className={cn(noteLine, stale && "text-signal")}>{origin}</span>
                            </th>
                            <td className="hidden md:table-cell" />
                            <td className="hidden md:table-cell" />
                            <td className={marginCol} />
                            <td className={cn(figure, "py-2.5 text-right", initialBalance < 0 && "text-no-funds-on-board")}>
                                {money(initialBalance, currencySymbol, 0)}
                            </td>
                            <td className={cn("hidden py-2.5 pl-6 text-sm lg:table-cell", stale ? "text-signal" : "text-board-muted")}>{origin}</td>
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
                                    <MonthRow row={row} currencySymbol={currencySymbol} tag={tagFor(row)} />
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
                                            <MonthRow row={g.rows[0]} currencySymbol={currencySymbol} tag={tagFor(g.rows[0])} />
                                        </Fragment>
                                    );
                                }
                                const worst = worstNote(g);
                                return (
                                    <Fragment key={g.year}>
                                        <tr className="border-t-2 border-board-line bg-board-line/40">
                                            <th scope="row" className="py-2 pr-3 text-left">
                                                <button
                                                    type="button"
                                                    onClick={() => toggle(g.year)}
                                                    aria-expanded={isOpen}
                                                    className="flex items-center gap-1.5 rounded-[3px] font-display text-[18px] sm:text-[20px] font-bold tracking-[0.08em] text-signal whitespace-nowrap hover:text-board-glyph focus-visible:outline-signal cursor-pointer"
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
                                                {worst && <span className={cn(noteLine, "pl-6")}>{worst}</span>}
                                            </th>
                                            <td className={cn(figure, "hidden py-2 pl-4 text-right text-board-muted md:table-cell")}>{money(g.income, currencySymbol, 0)}</td>
                                            <td className={cn(figure, "hidden py-2 pl-4 text-right text-board-muted md:table-cell")}>{money(g.expenses, currencySymbol, 0)}</td>
                                            <td className={cn(figure, marginCol, "py-2 pl-4 text-right")}>
                                                {signedMoney(g.margin, currencySymbol, 0)}
                                            </td>
                                            <td className={cn(figure, "py-2 pl-3 text-right sm:pl-4", g.balance < 0 && "text-no-funds-on-board")}>
                                                {money(g.balance, currencySymbol, 0)}
                                            </td>
                                            <td className="hidden py-2 pl-6 text-sm text-board-muted lg:table-cell">{worst}</td>
                                            <StatusCell status={g.status} prefix="Peor mes" />
                                        </tr>
                                        {isOpen && g.rows.map((row) => <MonthRow key={row.key} row={row} currencySymbol={currencySymbol} nested tag={tagFor(row)} />)}
                                    </Fragment>
                                );
                            })}
                    </tbody>
                </table>
            </div>
        </section>
    );
};
