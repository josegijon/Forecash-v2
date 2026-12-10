import { cn } from "@/ui/utils/cn";
import type { SplitSegment } from "./usePlanningModel";
import { money } from "./money";

interface EuroSplitProps {
    income: number;
    expenses: number;
    split: SplitSegment[];
    currencySymbol: string;
    monthName: string;
}

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/**
 * Where each euro of the month's income goes: one bar, a segment per expense
 * category in its fixed colour, and what is left in on-time green. When
 * expenses outrun income the bar is scaled to expenses and the overflow
 * past the income mark is called out.
 */
export const EuroSplit = ({ income, expenses, split, currencySymbol, monthName }: EuroSplitProps) => {
    const scale = Math.max(income, expenses);
    const left = income - expenses;
    const incomeMark = scale > 0 ? (income / scale) * 100 : 0;

    return (
        <figure className="flex flex-col gap-3 border-t border-hall-300 pt-4">
            <figcaption className="flex items-baseline justify-between gap-3">
                <span className="font-display text-lg font-semibold uppercase tracking-[0.06em]">
                    Cada euro que entra en {monthName}
                </span>
                {income > 0 && (
                    <span className="text-sm text-hall-700">{pct(Math.max(left, 0), income)} % se queda</span>
                )}
            </figcaption>

            <div className="relative">
                <div className="flex h-5 overflow-hidden rounded-[3px] bg-hall-200">
                    {split.map((s) => (
                        <span
                            key={s.id}
                            title={`${s.name}: ${money(s.amount, currencySymbol)}`}
                            style={{ width: `${(s.amount / scale) * 100}%` }}
                            className={cn("h-full border-r-2 border-hall-50 last:border-r-0", s.colorClass)}
                        />
                    ))}
                    {left > 0 && (
                        <span style={{ width: `${(left / scale) * 100}%` }} className="h-full bg-on-time" />
                    )}
                </div>
                {left < 0 && (
                    <span
                        aria-hidden
                        style={{ left: `${incomeMark}%` }}
                        className="absolute -top-1 -bottom-1 w-[3px] -translate-x-1/2 bg-board"
                    />
                )}
            </div>

            <ul className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm xs:grid-cols-2">
                {split.map((s) => (
                    <li key={s.id} className="flex items-center gap-2">
                        <span aria-hidden className={cn("h-2.5 w-2.5 shrink-0 rounded-[2px]", s.colorClass)} />
                        <span className="min-w-0 flex-1 truncate">{s.name}</span>
                        <span className="tabular-nums text-hall-700">{income > 0 ? `${pct(s.amount, income)} %` : money(s.amount, currencySymbol, 0)}</span>
                    </li>
                ))}
                {left > 0 && (
                    <li className="flex items-center gap-2 font-semibold">
                        <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-[2px] bg-on-time" />
                        <span className="flex-1">Te queda</span>
                        <span className="tabular-nums">{money(left, currencySymbol, 0)}</span>
                    </li>
                )}
            </ul>

            {left < 0 && (
                <p role="status" className="text-sm font-semibold text-destructive">
                    Gastas {money(-left, currencySymbol)} más de lo que entra. La marca negra es donde se acaban tus ingresos.
                </p>
            )}
        </figure>
    );
};
