import { currencySymbols, useSettingsStore, type Currency } from "@/store";
import { cn } from "@/ui/utils/cn";

const NAMES: Record<Currency, string> = { EUR: "Euro", USD: "Dólar", GBP: "Libra" };

/** Currency as one row of three keys. It only changes the symbol: amounts are not converted. */
export const CurrencyRow = () => {
    const currency = useSettingsStore((s) => s.currency);
    const setCurrency = useSettingsStore((s) => s.setCurrency);

    return (
        <section aria-labelledby="currency-title" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-md bg-hall-50 px-5 py-4 md:px-7">
            <div>
                <h2 id="currency-title" className="font-display text-2xl font-bold uppercase tracking-[0.04em]">Moneda</h2>
                <p className="text-sm text-hall-700">Solo cambia el símbolo; no convierte los importes.</p>
            </div>
            <div role="radiogroup" aria-labelledby="currency-title" className="flex gap-1.5">
                {(Object.keys(currencySymbols) as Currency[]).map((code) => {
                    const on = code === currency;
                    return (
                        <button
                            key={code}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            aria-label={NAMES[code]}
                            onClick={() => setCurrency(code)}
                            className={cn(
                                "grid h-12 w-14 place-items-center rounded-[3px] font-display text-[24px] font-semibold cursor-pointer",
                                on ? "bg-board text-board-glyph" : "border border-hall-300 text-hall-700 hover:border-board hover:text-board",
                            )}
                        >
                            {currencySymbols[code]}
                        </button>
                    );
                })}
            </div>
        </section>
    );
};
