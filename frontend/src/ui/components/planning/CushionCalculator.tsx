import { useEffect, useMemo, useRef, useState } from "react";

import { calculateCushion, type HouseholdIncomes, type LaborProfile, type RiskProfile } from "@core";

import { useCategoryStore, useScenarioItems, useScenarioStore } from "@/store";
import { MONTH_NAMES } from "@/ui/components/board/status";
import { cn } from "@/ui/utils/cn";
import { monthReaching, NON_ESSENTIAL_CATEGORIES, recurringExpenses } from "./cushionBase";
import { money } from "./money";

type Choice<T> = { value: T; label: string };

const LABOR: Choice<LaborProfile>[] = [
    { value: "funcionario", label: "Fijo o funcionario" },
    { value: "empleado", label: "Empleado" },
    { value: "autonomo", label: "Autónomo" },
];
const INCOMES: Choice<HouseholdIncomes>[] = [
    { value: "one", label: "Uno" },
    { value: "two", label: "Dos o más" },
];
const YES_NO: Choice<boolean>[] = [
    { value: false, label: "No" },
    { value: true, label: "Sí" },
];
const RISK: Choice<RiskProfile>[] = [
    { value: "justo", label: "Justo" },
    { value: "equilibrado", label: "Equilibrado" },
    { value: "conservador", label: "Conservador" },
];

/** Keeps "3.600 €" on one line inside running text. */
const nb = (text: string) => text.replace(/ /g, " ");

/** "4 meses", "4,5 meses", "1 mes". */
const months = (n: number) => `${n.toLocaleString("es-ES")} ${n === 1 ? "mes" : "meses"}`;

/**
 * A question answered with keys: one board-filled key is the answer.
 * A radio group: one tab stop, arrow keys move the answer.
 */
function Keys<T extends string | boolean>({ legend, choices, value, onChange }: { legend: string; choices: Choice<T>[]; value: T; onChange: (v: T) => void }) {
    const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        const i = choices.findIndex((c) => c.value === value);
        const next = (i + step + choices.length) % choices.length;
        onChange(choices[next].value);
        const keys = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]');
        keys[next]?.focus();
    };
    return (
        <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-[15px] font-semibold">{legend}</legend>
            <div role="radiogroup" onKeyDown={move} className="flex flex-wrap gap-1.5">
                {choices.map((c) => {
                    const on = c.value === value;
                    return (
                        <button
                            key={String(c.value)}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            tabIndex={on ? 0 : -1}
                            onClick={() => onChange(c.value)}
                            className={cn(
                                "h-11 rounded-[3px] px-3.5 sm:h-10 font-display text-[15px] font-semibold uppercase tracking-[0.06em] cursor-pointer",
                                on ? "bg-board text-board-glyph" : "border border-hall-300 text-hall-700 hover:border-board hover:text-board",
                            )}
                        >
                            {c.label}
                        </button>
                    );
                })}
            </div>
        </fieldset>
    );
}

interface CushionCalculatorProps {
    id: string;
    scenarioId: string;
    currencySymbol: string;
    onUse: (value: number) => void;
    onClose: () => void;
}

/**
 * The cushion calculator, opened in place under "Colchón mínimo": four
 * questions answered with keys on the left, the result on the right,
 * recalculated on every answer. The base is the monthly average of the
 * recurring expenses you would keep paying without income: all but
 * subscriptions and leisure by default, adjustable item by item.
 */
export const CushionCalculator = ({ id, scenarioId, currencySymbol, onUse, onClose }: CushionCalculatorProps) => {
    const items = useScenarioItems(scenarioId);
    const categories = useCategoryStore((s) => s.categories);
    const initialBalance = useScenarioStore((s) => s.scenarios.find((x) => x.id === scenarioId)?.initialBalance ?? 0);
    const [labor, setLabor] = useState<LaborProfile>("empleado");
    const [incomes, setIncomes] = useState<HouseholdIncomes>("one");
    const [dependants, setDependants] = useState(false);
    /** Item ids switched against their category's default. */
    const [toggled, setToggled] = useState<Set<string>>(() => new Set());
    const [showBase, setShowBase] = useState(false);
    const [risk, setRisk] = useState<RiskProfile>("equilibrado");
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => ref.current?.focus(), []);

    const recurring = useMemo(() => recurringExpenses(items), [items]);
    const counts = (id: string, categoryId: string) => !NON_ESSENTIAL_CATEGORIES.has(categoryId) !== toggled.has(id);
    const fixedExpenses = Math.round(recurring.reduce((sum, r) => sum + (counts(r.item.id, r.item.categoryId) ? r.monthly : 0), 0));
    const toggle = (id: string) => setToggled((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id); else next.add(id);
        return next;
    });

    const result = calculateCushion({ laborProfile: labor, hasDependants: dependants, incomes, riskProfile: risk }, fixedExpenses);
    const noExpenses = fixedExpenses === 0;
    const reach = noExpenses || initialBalance >= result.totalAmount ? null : monthReaching(items, initialBalance, result.totalAmount);
    const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? "Sin categoría";

    return (
        <div
            id={id}
            ref={ref}
            tabIndex={-1}
            role="region"
            aria-labelledby={`${id}-title`}
            onKeyDown={(e) => e.key === "Escape" && onClose()}
            className="mt-5 rounded-[3px] border border-hall-300 bg-hall-100/60 p-4 outline-none md:p-5"
        >
            <h3 id={`${id}-title`} className="font-display text-[20px] font-bold uppercase tracking-[0.04em]">¿Cuánto colchón necesitas?</h3>
            <p className="mb-4 max-w-[62ch] text-sm text-hall-700">
                Se calcula en meses de gastos imprescindibles: los que seguirías pagando aunque dejaras de cobrar.
            </p>

            {noExpenses && (
                <p role="status" className="mb-4 flex items-center gap-2 text-[15px] font-semibold">
                    <span aria-hidden className="h-3 w-3 shrink-0 rounded-[2px] bg-signal" />
                    {recurring.length === 0
                        ? "Apunta primero tus gastos fijos; el colchón se calcula a partir de ellos."
                        : "Ningún gasto cuenta como imprescindible: marca alguno en «Ver qué gastos cuentan»."}
                </p>
            )}

            <div className="grid gap-6 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="flex flex-col gap-4">
                    <Keys legend="¿Cómo trabajas?" choices={LABOR} value={labor} onChange={setLabor} />
                    <Keys legend="¿Cuántos sueldos entran en casa?" choices={INCOMES} value={incomes} onChange={setIncomes} />
                    <Keys legend="¿Tienes personas a cargo?" choices={YES_NO} value={dependants} onChange={setDependants} />
                    <Keys legend="¿Cuánto margen quieres?" choices={RISK} value={risk} onChange={setRisk} />
                </div>

                <div className="flex flex-col gap-3 @2xl:border-l @2xl:border-hall-300 @2xl:pl-6">
                    <div aria-live="polite">
                        <p className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700">Tu colchón</p>
                        <p className="font-display text-[34px] font-semibold leading-none tabular-nums">
                            {noExpenses ? "—" : money(result.totalAmount, currencySymbol, 0)}
                        </p>
                        <p className="mt-1.5 text-sm text-hall-700">
                            {months(result.totalMonths)} de gastos imprescindibles × {money(fixedExpenses, currencySymbol, 0)}/mes
                            {Math.round(result.totalMonths * fixedExpenses) !== result.totalAmount && (
                                <>, redondeado a la centena</>
                            )}
                        </p>
                        {!noExpenses && (
                            <p className="mt-2 flex items-start gap-2 text-[15px] font-semibold">
                                <span aria-hidden className={cn("mt-1.5 h-3 w-3 shrink-0 rounded-[2px]", initialBalance >= result.totalAmount ? "bg-on-time" : "bg-signal")} />
                                <span>
                                    {initialBalance >= result.totalAmount
                                        ? `Ya lo tienes: hoy hay ${nb(money(initialBalance, currencySymbol, 0))} en la cuenta.`
                                        : `Hoy tienes ${nb(money(initialBalance, currencySymbol, 0))}: te faltan ${nb(money(result.totalAmount - initialBalance, currencySymbol, 0))}. ${reach ? `Con tu plan lo alcanzas en ${MONTH_NAMES[reach.month]} de ${reach.year}.` : "Con tu plan no lo alcanzas en los próximos diez años."}`}
                                </span>
                            </p>
                        )}
                    </div>

                    {recurring.length > 0 && (
                        <div>
                            <button
                                type="button"
                                aria-expanded={showBase}
                                aria-controls={`${id}-base`}
                                onClick={() => setShowBase((v) => !v)}
                                className="text-sm font-semibold underline decoration-hall-500 underline-offset-4 hover:decoration-board cursor-pointer"
                            >
                                {showBase ? "Ocultar los gastos" : "Ver qué gastos cuentan"}
                            </button>
                            {showBase && (
                                <ul id={`${id}-base`} aria-label="Gastos que cuentan para el colchón" className="mt-2 flex flex-col">
                                    {recurring.map(({ item, monthly }) => {
                                        const on = counts(item.id, item.categoryId);
                                        return (
                                            <li key={item.id} className="border-t border-hall-300">
                                                <label className="flex cursor-pointer items-center gap-3 py-1.5">
                                                    <input type="checkbox" checked={on} onChange={() => toggle(item.id)} className="h-4 w-4 shrink-0 accent-board" />
                                                    <span className={cn("min-w-0 flex-1", !on && "text-hall-700 line-through decoration-hall-500")}>
                                                        <span className="block truncate text-[15px] font-semibold">{item.name}</span>
                                                        <span className="block text-[12px] text-hall-700">{categoryName(item.categoryId)}</span>
                                                    </span>
                                                    <span className={cn("shrink-0 font-display text-[15px] font-semibold tabular-nums", !on && "text-hall-700")}>
                                                        {money(Math.round(monthly), currencySymbol, 0)}/mes
                                                    </span>
                                                </label>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    )}

                    <ul aria-label="Cómo se calcula" className="flex flex-col">
                        {result.breakdown.map((step, i) => (
                            <li key={step.label} className="flex items-baseline justify-between gap-4 border-t border-hall-300 py-2">
                                <span className="min-w-0">
                                    <span className="block text-[15px] font-semibold">{step.label}</span>
                                    <span className="block text-[13px] text-hall-700">{step.description}</span>
                                </span>
                                <span className="shrink-0 font-display text-[18px] font-semibold tabular-nums">
                                    {i === 0 ? months(step.months) : `${step.months > 0 ? "+" : "−"} ${months(Math.abs(step.months))}`}
                                </span>
                            </li>
                        ))}
                        <li className="flex items-baseline justify-between gap-4 border-t-2 border-board py-2">
                            <span className="font-display text-[15px] font-semibold uppercase tracking-[0.1em]">Total</span>
                            <span className="font-display text-[18px] font-bold tabular-nums">{months(result.totalMonths)}</span>
                        </li>
                    </ul>

                    <div className="mt-1 flex flex-wrap gap-2">
                        <button
                            type="button"
                            disabled={noExpenses}
                            onClick={() => onUse(result.totalAmount)}
                            className="h-10 rounded-[3px] bg-board px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
                        >
                            {noExpenses ? "Usar" : `Usar ${money(result.totalAmount, currencySymbol, 0)}`}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-10 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
