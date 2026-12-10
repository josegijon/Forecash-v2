import { useId, useRef, useState } from "react";

import { parseISODate } from "@core";
import { parseAmount } from "@/ui/utils/currencyInputFormat";
import { cn } from "@/ui/utils/cn";
import { MONTH_NAMES } from "./usePlanningModel";
import { money, spokenMoney } from "./money";
import { announceSetting } from "./settingToast";

/** After this many days the starting balance is probably out of date. */
const STALE_AFTER_DAYS = 31;

const daysSince = (iso: string) => {
    const { year, month, day } = parseISODate(iso);
    const then = new Date(year, month, day);
    return Math.floor((Date.now() - then.getTime()) / 86_400_000);
};

const ago = (days: number) => {
    const months = Math.floor(days / 30);
    return months <= 1 ? "hace más de un mes" : `hace ${months} meses`;
};

interface BalanceOriginRowProps {
    balance: number;
    /** YYYY-MM-DD, when the balance was written down; old data has none. */
    balanceDate?: string;
    currencySymbol: string;
    onChange: (value: number) => void;
}

/**
 * The board's first line: where the trip starts. Today's balance, the day
 * it was written down, and a quiet way to change it. When it is more than
 * a month old, the line asks whether it still holds.
 */
export const BalanceOriginRow = ({ balance, balanceDate, currencySymbol, onChange }: BalanceOriginRowProps) => {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const cancelled = useRef(false);
    const labelId = useId();

    const days = balanceDate ? daysSince(balanceDate) : null;
    const stale = days !== null && days > STALE_AFTER_DAYS;
    const dated = balanceDate ? parseISODate(balanceDate) : null;

    const start = () => {
        cancelled.current = false;
        setDraft(balance === 0 ? "" : balance.toString().replace(".", ","));
        setEditing(true);
        requestAnimationFrame(() => inputRef.current?.select());
    };

    const finish = () => {
        setEditing(false);
        // Back to the button that opened the field, for keyboard users.
        requestAnimationFrame(() => buttonRef.current?.focus());
    };

    const commit = () => {
        if (cancelled.current) return;
        // A blank field leaves the balance as it was; type 0 to set zero.
        const value = parseAmount(draft, true);
        if (value !== null && value !== balance) {
            onChange(value);
            announceSetting("Saldo de hoy", balance, value, currencySymbol, () => onChange(balance));
        }
        finish();
    };

    return (
        <tr className="border-t border-board-line">
            <th
                scope="row"
                id={labelId}
                className="w-24 py-2.5 pr-3 text-left align-top font-display text-[22px] font-semibold tracking-[0.04em] text-board-muted md:w-32"
            >
                <abbr title="Saldo en cuenta hoy, punto de partida" className="no-underline">HOY</abbr>
            </th>
            <td className="py-2.5 pr-3 align-top">
                {editing ? (
                    <span className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-board-glyph bg-board-line px-2">
                        <input
                            ref={inputRef}
                            aria-label="Saldo en cuenta hoy"
                            inputMode="decimal"
                            value={draft}
                            placeholder="0,00"
                            onChange={(e) => /^-?[\d.,]*$/.test(e.target.value) && setDraft(e.target.value)}
                            onBlur={commit}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") inputRef.current?.blur();
                                if (e.key === "Escape") {
                                    cancelled.current = true;
                                    finish();
                                }
                            }}
                            className="w-28 bg-transparent font-display text-[22px] font-semibold text-board-glyph outline-none placeholder:text-board-muted"
                        />
                        <span className="font-display text-[22px] font-semibold">{currencySymbol}</span>
                    </span>
                ) : (
                    <span
                        aria-label={spokenMoney(balance, currencySymbol)}
                        className={cn("font-display text-[22px] font-semibold", balance < 0 && "text-no-funds-on-board")}
                    >
                        {money(balance, currencySymbol, 0)}
                    </span>
                )}
                {dated && !editing && (
                    <span className={cn("block text-[13px] leading-snug sm:ml-3 sm:inline sm:text-sm", stale ? "text-signal" : "text-board-muted")}>
                        {stale
                            ? `Anotado ${ago(days!)}. ¿Sigue siendo tu saldo?`
                            : `Anotado el ${dated.day} de ${MONTH_NAMES[dated.month]}`}
                    </span>
                )}
            </td>
            <td className="py-1.5 text-right align-top sm:py-2.5">
                {!editing && (
                    <button
                        type="button"
                        ref={buttonRef}
                        onClick={start}
                        aria-label={stale ? "Actualizar el saldo de hoy" : "Cambiar el saldo de hoy"}
                        className={cn(
                            "inline-flex min-h-11 items-center rounded-[3px] px-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] whitespace-nowrap cursor-pointer sm:min-h-8",
                            stale
                                ? "bg-signal text-board hover:bg-signal/90"
                                : "text-board-muted underline underline-offset-4 hover:text-board-glyph",
                        )}
                    >
                        {stale ? "Actualizar" : "Cambiar"}
                    </button>
                )}
            </td>
        </tr>
    );
};
