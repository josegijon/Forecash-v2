import { useId, useState } from "react";
import { Calculator } from "lucide-react";

import { useScenarioStore } from "@/store";
import { parseInput } from "@/ui/utils/currencyInputFormat";
import { cn } from "@/ui/utils/cn";
import { CushionCalculator } from "./CushionCalculator";
import { euros, money } from "./money";

interface MoneyFieldProps {
    label: string;
    hint: string;
    value: number;
    currencySymbol: string;
    onChange: (value: number) => void;
    action?: React.ReactNode;
}

/** A plan setting: shows the formatted value, edits as plain text, saves on blur or Enter. */
const MoneyField = ({ label, hint, value, currencySymbol, onChange, action }: MoneyFieldProps) => {
    const [draft, setDraft] = useState<string | null>(null);
    const id = useId();
    const shown = draft ?? (value === 0 ? "" : euros(value, value % 1 === 0 ? 0 : 2));

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700">
                {label}
            </label>
            <div className="flex items-center gap-2">
                <div className="flex h-11 min-w-0 flex-1 items-center rounded-[3px] border border-hall-300 bg-hall-50 px-3 focus-within:border-board focus-within:shadow-[0_0_0_1px_var(--color-board)]">
                    <input
                        id={id}
                        inputMode="decimal"
                        value={shown}
                        placeholder="Sin definir"
                        onFocus={() => setDraft(value === 0 ? "" : value.toString().replace(".", ","))}
                        onChange={(e) => /^[\d.,]*$/.test(e.target.value) && setDraft(e.target.value)}
                        onBlur={() => {
                            if (draft !== null) onChange(parseInput(draft, false));
                            setDraft(null);
                        }}
                        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                        className="min-w-0 flex-1 bg-transparent font-display text-[22px] font-semibold outline-none placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:text-hall-700"
                    />
                    <span className="font-display text-lg font-semibold text-hall-700">{currencySymbol}</span>
                </div>
                {action}
            </div>
            <p className="text-[13px] leading-snug text-hall-700">{hint}</p>
        </div>
    );
};

interface MeterProps {
    label: string;
    current: number;
    goal: number;
    currencySymbol: string;
}

const Meter = ({ label, current, goal, currencySymbol }: MeterProps) => {
    const ratio = goal > 0 ? Math.max(0, Math.min(current / goal, 1)) : 0;
    const reached = current >= goal;
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold">{label}</span>
                <span className="tabular-nums text-hall-700">
                    {money(current, currencySymbol, 0)} de {money(goal, currencySymbol, 0)}
                </span>
            </div>
            <div
                role="meter"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={goal}
                aria-valuenow={Math.max(0, Math.min(current, goal))}
                className="h-2.5 overflow-hidden rounded-[2px] bg-hall-200"
            >
                <div
                    style={{ width: `${ratio * 100}%` }}
                    className={cn("h-full transition-[width] duration-500 ease-out-expo", reached ? "bg-on-time" : "bg-board")}
                />
            </div>
        </div>
    );
};

interface PlanGoalsProps {
    scenarioId: string;
    savingsGoal: number;
    cushion: number;
    capitalGoal: number;
    margin: number;
    monthName: string;
    balanceThisMonth: number;
    currencySymbol: string;
}

export const PlanGoals = ({
    scenarioId,
    savingsGoal,
    cushion,
    capitalGoal,
    margin,
    monthName,
    balanceThisMonth,
    currencySymbol,
}: PlanGoalsProps) => {
    const setSavingsGoal = useScenarioStore((s) => s.setSavingsGoal);
    const setCushionBalance = useScenarioStore((s) => s.setCushionBalance);
    const setCapitalGoal = useScenarioStore((s) => s.setCapitalGoal);
    const [showCalculator, setShowCalculator] = useState(false);
    const calculatorId = useId();

    const hasMeters = savingsGoal > 0 || capitalGoal > 0;

    return (
        <section aria-labelledby="goals-title" className="rounded-md bg-hall-50 px-5 py-5 md:px-6">
            <h2 id="goals-title" className="mb-1 font-display text-2xl font-bold uppercase tracking-[0.06em]">
                Tu colchón y objetivos
            </h2>
            <p className="mb-5 max-w-[60ch] text-[15px] text-hall-700">
                El colchón decide cuándo un mes sale «bajo colchón» en el panel. Los objetivos son opcionales.
            </p>

            <div className="grid gap-5 md:grid-cols-3">
                <MoneyField
                    label="Colchón mínimo"
                    hint="Lo que no quieres bajar nunca en la cuenta."
                    value={cushion}
                    currencySymbol={currencySymbol}
                    onChange={(v) => setCushionBalance(scenarioId, v)}
                    action={
                        <button
                            type="button"
                            onClick={() => setShowCalculator((v) => !v)}
                            aria-expanded={showCalculator}
                            aria-controls={calculatorId}
                            aria-label="Calcular cuánto debería ser mi colchón"
                            title="Calcular mi colchón"
                            className={cn(
                                "grid h-11 w-11 shrink-0 place-items-center rounded-[3px] border cursor-pointer",
                                showCalculator ? "border-board bg-board text-board-glyph" : "border-hall-300 text-hall-700 hover:border-board hover:text-board",
                            )}
                        >
                            <Calculator size={18} />
                        </button>
                    }
                />
                <MoneyField
                    label="Ahorro al mes"
                    hint="Cuánto quieres que te sobre cada mes."
                    value={savingsGoal}
                    currencySymbol={currencySymbol}
                    onChange={(v) => setSavingsGoal(scenarioId, v)}
                />
                <MoneyField
                    label="Objetivo de capital"
                    hint="La cantidad que quieres llegar a tener."
                    value={capitalGoal}
                    currencySymbol={currencySymbol}
                    onChange={(v) => setCapitalGoal(scenarioId, v > 0 ? v : undefined)}
                />
            </div>

            {showCalculator && (
                <CushionCalculator
                    id={calculatorId}
                    scenarioId={scenarioId}
                    currencySymbol={currencySymbol}
                    onUse={(value) => { setCushionBalance(scenarioId, value); setShowCalculator(false); }}
                    onClose={() => setShowCalculator(false)}
                />
            )}

            {hasMeters && (
                <div className="mt-6 grid gap-5 border-t border-hall-300 pt-5 md:grid-cols-2">
                    {savingsGoal > 0 && (
                        <Meter label={`Ahorro de ${monthName}`} current={margin} goal={savingsGoal} currencySymbol={currencySymbol} />
                    )}
                    {capitalGoal > 0 && (
                        <Meter label="Capital a fin de este mes" current={balanceThisMonth} goal={capitalGoal} currencySymbol={currencySymbol} />
                    )}
                </div>
            )}

        </section>
    );
};
