import { useId, useMemo, useRef, useState } from "react";

import { toISODateString, type CashflowItem } from "@core";

import { FREQUENCY_LABELS } from "@/ui/utils/frequencyLabels";
import { euros } from "@/ui/components/planning/money";
import { parseAmount, parseInput } from "@/ui/utils/currencyInputFormat";
import { cn } from "@/ui/utils/cn";
import { editProblem, type Change } from "./changes";
import { monthOf, monthOptions } from "./describeChange";

const field =
    "h-10 w-full min-w-0 rounded-[3px] border border-hall-300 bg-hall-50 px-3 text-[15px] text-board transition-colors " +
    "hover:border-hall-500 focus:border-board focus:shadow-[0_0_0_1px_var(--color-board)] focus:outline-none";
const label = "font-display text-xs font-semibold uppercase tracking-[0.12em] text-hall-700";
const invalid = "border-destructive hover:border-destructive focus:border-destructive focus:shadow-[0_0_0_1px_var(--color-destructive)]";

interface ChangeEditorProps {
    item: CashflowItem;
    /** The change already tried on this item, if any. */
    current?: Change;
    currencySymbol: string;
    onTry: (change: Change) => void;
    /** Nothing differs from the plan any more: forget the change. */
    onClear: () => void;
    onCancel: () => void;
}

/**
 * What can be tried on one plan item: another amount, another month (a
 * one-off) or another start and end (a recurring item), or going without it.
 */
export const ChangeEditor = ({ item, current, currencySymbol, onTry, onClear, onCancel }: ChangeEditorProps) => {
    const id = useId();
    const edit = current?.kind === "edit" ? current : undefined;
    const once = item.frequency === "once";
    const months = useMemo(() => monthOptions(), []);

    const [amount, setAmount] = useState(euros(edit?.amount ?? item.amount, 2));
    const [start, setStart] = useState<string>(edit?.startDate ?? item.startDate);
    const [end, setEnd] = useState<string>(edit?.endDate === undefined ? item.endDate ?? "" : edit.endDate ?? "");
    const [problem, setProblem] = useState<string>();
    const amountRef = useRef<HTMLInputElement>(null);

    // Keep the item's own months selectable even when they are in the past.
    const withOwn = (value: string) =>
        !value || months.some((m) => m.value === value) ? months : [{ value, label: monthOf(value) }, ...months];

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const n = parseInput(amount, false);
        const change: Extract<Change, { kind: "edit" }> = { kind: "edit", itemId: item.id };
        if (n !== item.amount) change.amount = n;
        if (start !== item.startDate) change.startDate = toISODateString(start);
        if (!once && end !== (item.endDate ?? "")) change.endDate = end ? toISODateString(end) : null;

        if (change.amount === undefined && change.startDate === undefined && change.endDate === undefined) {
            onClear();
            return;
        }
        const wrong = editProblem(item, change);
        if (wrong) {
            setProblem(wrong);
            if (change.amount !== undefined && change.amount <= 0) amountRef.current?.focus();
            return;
        }
        onTry(change);
    };

    return (
        <form
            onSubmit={submit}
            onKeyDown={(e) => e.key === "Escape" && onCancel()}
            aria-label={`Probar un cambio en ${item.name}`}
            className="flex flex-col gap-3 rounded-[4px] bg-hall-100 p-3"
        >
            <p className="text-sm text-hall-700">
                <span className="font-semibold text-board">{item.name}</span> · {FREQUENCY_LABELS[item.frequency].toLowerCase()}
            </p>
            <div className={"grid grid-cols-1 gap-3 sm:grid-cols-2"}>
                <label className={cn("flex flex-col gap-1", !once && "sm:col-span-2 sm:max-w-[calc(50%-0.375rem)]")}>
                    <span className={label}>Importe</span>
                    <span className="relative flex">
                        <input
                            ref={amountRef}
                            autoFocus
                            inputMode="decimal"
                            value={amount}
                            onChange={(e) => { setAmount(e.target.value); setProblem(undefined); }}
                            onBlur={(e) => {
                                const n = parseAmount(e.currentTarget.value, false);
                                if (n !== null && n > 0) setAmount(euros(n, 2));
                            }}
                            className={cn(field, "pr-8 text-right tabular-nums", problem && invalid)}
                            aria-invalid={problem ? true : undefined}
                            aria-describedby={problem ? `${id}-problem` : undefined}
                        />
                        <span aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-hall-700">{currencySymbol}</span>
                    </span>
                </label>
                {once ? (
                    <label className="flex flex-col gap-1">
                        <span className={label}>Mes</span>
                        <select value={start} onChange={(e) => { setStart(e.target.value); setProblem(undefined); }} className={cn(field, "cursor-pointer")}>
                            {withOwn(start).map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                        </select>
                    </label>
                ) : (
                    <>
                        <label className="flex flex-col gap-1">
                            <span className={label}>Desde</span>
                            <select value={start} onChange={(e) => { setStart(e.target.value); setProblem(undefined); }} className={cn(field, "cursor-pointer")}>
                                {withOwn(start).map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                            </select>
                        </label>
                        <label className="flex flex-col gap-1">
                            <span className={label}>Hasta</span>
                            <select value={end} onChange={(e) => { setEnd(e.target.value); setProblem(undefined); }} className={cn(field, "cursor-pointer")}>
                                <option value="">Sin fin</option>
                                {withOwn(end).map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                            </select>
                    </label>
                    </>
                )}
            </div>
            {problem && <p id={`${id}-problem`} role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="submit"
                    className="h-10 rounded-[3px] bg-board px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer"
                >
                    Probar
                </button>
                <button
                    type="button"
                    onClick={() => onTry({ kind: "remove", itemId: item.id })}
                    className="h-10 rounded-[3px] border border-destructive px-3 text-sm font-semibold text-destructive hover:bg-destructive hover:text-white cursor-pointer"
                >
                    Probar sin esta partida
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    className="h-10 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                >
                    Cancelar
                </button>
            </div>
        </form>
    );
};
