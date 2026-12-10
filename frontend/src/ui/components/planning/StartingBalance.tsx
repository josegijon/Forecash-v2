import { useId, useState } from "react";
import { ArrowRight } from "lucide-react";

import { parseInput } from "@/ui/utils/currencyInputFormat";

interface StartingBalanceProps {
    currencySymbol: string;
    onSubmit: (value: number) => void;
}

/**
 * First run, step one: the balance the projection starts from. Asked once;
 * after this it lives on the board's first line ("HOY") and rarely changes.
 */
export const StartingBalance = ({ currencySymbol, onSubmit }: StartingBalanceProps) => {
    const [draft, setDraft] = useState("");
    const titleId = useId();
    const hintId = useId();

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(parseInput(draft, true));
        // Step two: straight into the first item.
        requestAnimationFrame(() =>
            document.querySelector<HTMLInputElement>('form[aria-label="Añadir partida"] input')?.focus(),
        );
    };

    return (
        <form
            onSubmit={submit}
            aria-labelledby={titleId}
            aria-describedby={hintId}
            className="flex flex-col gap-4"
        >
            <div className="flex flex-col gap-1.5">
                <h2 id={titleId} className="font-display text-[30px] font-bold uppercase leading-tight tracking-[0.04em]">
                    ¿Cuánto tienes hoy en la cuenta?
                </h2>
                <p id={hintId} className="max-w-[52ch] text-[15px] text-hall-700">
                    Es el punto de partida de la proyección. Lo pones una vez; luego lo verás en la
                    primera línea del panel de meses, por si quieres cambiarlo.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <label className="flex h-14 items-center gap-2 rounded-[3px] border border-hall-300 bg-hall-50 px-3 focus-within:border-board focus-within:shadow-[0_0_0_1px_var(--color-board)]">
                    <span className="sr-only">Saldo en cuenta hoy</span>
                    <input
                        autoFocus
                        inputMode="decimal"
                        value={draft}
                        placeholder="0,00"
                        onChange={(e) => /^-?[\d.,]*$/.test(e.target.value) && setDraft(e.target.value)}
                        className="w-44 bg-transparent text-right font-display text-[30px] font-semibold outline-none placeholder:text-hall-700"
                    />
                    <span className="font-display text-[26px] font-semibold">{currencySymbol}</span>
                </label>
                <button
                    type="submit"
                    className="flex h-14 items-center gap-2 rounded-[3px] bg-board px-5 font-display text-lg font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer"
                >
                    Empezar
                    <ArrowRight size={18} aria-hidden />
                </button>
            </div>
        </form>
    );
};
