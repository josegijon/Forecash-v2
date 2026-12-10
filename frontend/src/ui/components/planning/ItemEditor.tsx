import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CalendarRange, ChevronDown } from "lucide-react";

import {
    addMonths,
    parseISODate,
    toISODateString,
    toISOFirstOfMonth,
    validateCashflowItem,
    type CashflowItem,
    type Frequency,
} from "@core";

import type { Category } from "@/store";
import { FREQUENCY_LABELS } from "@/ui/utils/frequencyLabels";
import { parseAmount } from "@/ui/utils/currencyInputFormat";
import { cn } from "@/ui/utils/cn";
import { MONTH_NAMES } from "./usePlanningModel";
import { euros } from "./money";
import { examplePlaceholder, guessCategory } from "./guessCategory";

export type ItemDraft = Omit<CashflowItem, "id" | "scenarioId">;

const MONTHS_AHEAD = 60;

const monthOptions = (earliestISO?: string) => {
    const now = new Date();
    const today = { year: now.getFullYear(), month: now.getMonth() };
    let from = today;
    if (earliestISO) {
        const e = parseISODate(earliestISO);
        if (e.year * 12 + e.month < today.year * 12 + today.month) from = { year: e.year, month: e.month };
    }
    const total = (today.year - from.year) * 12 + (today.month - from.month) + MONTHS_AHEAD;
    return Array.from({ length: total + 1 }, (_, i) => {
        const ym = addMonths(from, i);
        return { value: toISOFirstOfMonth(ym), label: `${MONTH_NAMES[ym.month]} ${ym.year}` };
    });
};

const thisMonthISO = () => {
    const now = new Date();
    return toISOFirstOfMonth({ year: now.getFullYear(), month: now.getMonth() });
};

const fieldBase =
    "h-11 rounded-[3px] border border-hall-300 bg-hall-50 px-3 text-[15px] text-board transition-colors sm:h-10 " +
    "hover:border-hall-500 focus:border-board focus:shadow-[0_0_0_1px_var(--color-board)] focus:outline-none focus-visible:outline-none";

const invalidField = "border-destructive hover:border-destructive focus:border-destructive focus:shadow-[0_0_0_1px_var(--color-destructive)]";

const Field = ({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) => (
    <label className={cn("flex min-w-0 flex-col gap-1", className)}>
        <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-hall-700">{label}</span>
        {children}
    </label>
);

/** Native select (keyboard and mobile pickers for free) with the board chevron. */
const Select = ({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) => (
    <span className="relative flex">
        <select {...props} className={cn(fieldBase, "w-full min-w-0 appearance-none pr-8 cursor-pointer")}>
            {children}
        </select>
        <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-hall-700" />
    </span>
);

interface ItemEditorProps {
    mode: "add" | "edit";
    initial?: CashflowItem;
    categories: Category[];
    currencySymbol: string;
    /** Type preselected when adding (from the active filter). */
    defaultType?: "income" | "expense";
    /** Add mode only: one line (sign, name, amount) with the rest behind a toggle. */
    compact?: boolean;
    onSubmit: (draft: ItemDraft) => void;
    onCancel?: () => void;
    onDelete?: () => void;
    /** Edit mode: add a copy of the item, to start a similar one from it. */
    onDuplicate?: () => void;
    /** Edit mode: reports whether the fields differ from the item. */
    onDirtyChange?: (dirty: boolean) => void;
    /** Edit mode: bumped when another row was clicked over unsaved changes. */
    attention?: number;
    /** Names already in the plan, so the placeholder suggests something new. */
    takenNames?: string[];
    /** Words for the buttons where the editor means something else (Simulaciones: "Probar", "Quitar"). */
    submitLabel?: string;
    deleteLabel?: string;
    /** Focus the name field on mount (always in edit mode). */
    autoFocusName?: boolean;
}

/**
 * Inline item editor, used both as the add row at the end of the list and
 * in place of a row being edited. Dates live behind "Fechas" so the common
 * case (name, amount, monthly) is three fields and Enter.
 */
export const ItemEditor = ({
    mode,
    initial,
    categories,
    currencySymbol,
    defaultType = "expense",
    compact = false,
    onSubmit,
    onCancel,
    onDelete,
    onDuplicate,
    onDirtyChange,
    attention = 0,
    takenNames = [],
    submitLabel,
    deleteLabel = "Borrar",
    autoFocusName = false,
}: ItemEditorProps) => {
    const [type, setType] = useState<"income" | "expense">(initial?.type ?? defaultType);
    const [name, setName] = useState(initial?.name ?? "");
    const [amount, setAmount] = useState(initial ? euros(initial.amount, 2) : "");
    const [frequency, setFrequency] = useState<Frequency>(initial?.frequency ?? "monthly");
    const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
    const [startDate, setStartDate] = useState<string>(initial?.startDate ?? thisMonthISO());
    const [endDate, setEndDate] = useState<string>(initial?.endDate ?? "");
    const [showDates, setShowDates] = useState(!!initial?.endDate);
    const [expanded, setExpanded] = useState(!compact);
    const [error, setError] = useState<{ message: string; field?: "name" | "amount" } | null>(null);
    const nameRef = useRef<HTMLInputElement>(null);
    const amountRef = useRef<HTMLInputElement>(null);
    const errorId = useId();

    const typeCategories = categories.filter((c) => c.type === type);
    // A category the visitor picked wins; otherwise a guess from the name, then the first one.
    const effectiveCategory = typeCategories.some((c) => c.id === categoryId)
        ? categoryId
        : guessCategory(name, type, categories) ?? typeCategories[0]?.id ?? "";
    const months = useMemo(() => monthOptions(initial?.startDate), [initial?.startDate]);
    const saveRef = useRef<HTMLButtonElement>(null);

    const isDirty =
        mode === "edit" && !!initial &&
        (type !== initial.type ||
            name !== initial.name ||
            parseAmount(amount, false) !== initial.amount ||
            frequency !== initial.frequency ||
            effectiveCategory !== initial.categoryId ||
            startDate !== initial.startDate ||
            (endDate || "") !== (initial.endDate || ""));

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    // Another row was clicked over unsaved changes: point at the way out.
    useEffect(() => {
        if (attention > 0) saveRef.current?.focus();
    }, [attention]);

    const reset = () => {
        setName("");
        setCategoryId("");
        setAmount("");
        setEndDate("");
        setShowDates(false);
        setExpanded(!compact);
        setStartDate(thisMonthISO());
        setError(null);
        nameRef.current?.focus();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = parseAmount(amount, false) ?? 0;
        const fail = (message: string, field?: "name" | "amount") => {
            setError({ message, field });
            (field === "name" ? nameRef : field === "amount" ? amountRef : null)?.current?.focus();
        };
        if (!name.trim()) return fail("Escribe un nombre para la partida.", "name");
        if (parsed <= 0) return fail("El importe tiene que ser mayor que cero.", "amount");
        if (!effectiveCategory) return fail("Crea antes una categoría en Datos.");

        const draft: ItemDraft = {
            type,
            name: name.trim(),
            amount: parsed,
            categoryId: effectiveCategory,
            frequency,
            startDate: toISODateString(startDate),
            ...(frequency !== "once" && endDate ? { endDate: toISODateString(endDate) } : {}),
        };

        if (validateCashflowItem({ ...draft, scenarioId: "check" }).includes("END_DATE_BEFORE_START_DATE")) {
            return fail("El último mes no puede ser anterior al primero.");
        }

        onSubmit(draft);
        if (mode === "add") reset();
    };

    const oneLine = compact && !expanded;

    const nameInput = (
        <input
            ref={nameRef}
            value={name}
            onChange={(e) => { setName(e.target.value); setError(null); }}
            placeholder={examplePlaceholder(type, takenNames)}
            autoFocus={mode === "edit" || autoFocusName}
            aria-label={oneLine ? "Nombre" : undefined}
            aria-invalid={error?.field === "name" || undefined}
            aria-describedby={error?.field === "name" ? errorId : undefined}
            className={cn(fieldBase, "w-full placeholder:text-hall-700", error?.field === "name" && invalidField)}
        />
    );

    const amountInput = (
        <input
            ref={amountRef}
            inputMode="decimal"
            value={amount}
            onChange={(e) => /^[\d.,]*$/.test(e.target.value) && (setAmount(e.target.value), setError(null))}
            // Show the amount as it was read ("1.500" → "1.500,00"), so a misreading is visible.
            // Reads the field itself: after "Añadir" resets it, a stale draft must not come back.
            onBlur={(e) => {
                const parsed = parseAmount(e.currentTarget.value, false);
                if (parsed !== null && parsed > 0) setAmount(euros(parsed, 2));
            }}
            placeholder="0,00"
            aria-label={oneLine ? `Importe (${currencySymbol})` : undefined}
            aria-invalid={error?.field === "amount" || undefined}
            aria-describedby={error?.field === "amount" ? errorId : undefined}
            className={cn(fieldBase, "w-full text-right font-semibold tabular-nums placeholder:text-hall-700", error?.field === "amount" && invalidField)}
        />
    );

    const errorLine = error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-destructive">{error.message}</p>
    );

    if (oneLine) {
        const categoryName = typeCategories.find((c) => c.id === effectiveCategory)?.name;
        return (
            <form onSubmit={submit} aria-label="Añadir partida" aria-describedby={error ? errorId : undefined} className="@container flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2 @sm:flex-nowrap">
                    <div role="group" aria-label="Tipo" className="flex h-11 shrink-0 rounded-[3px] border border-hall-300 bg-hall-50 p-0.5 sm:h-10">
                        {(["income", "expense"] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                aria-pressed={type === t}
                                aria-label={t === "income" ? "Ingreso" : "Gasto"}
                                title={t === "income" ? "Ingreso" : "Gasto"}
                                onClick={() => setType(t)}
                                className={cn(
                                    "w-10 rounded-[2px] font-display text-[22px] font-bold leading-none cursor-pointer sm:w-9",
                                    type === t ? "bg-board text-board-glyph" : "text-hall-700 hover:text-board",
                                )}
                            >
                                {t === "income" ? "+" : "−"}
                            </button>
                        ))}
                    </div>
                    <div className="min-w-0 flex-1 basis-[calc(100%-6.5rem)] @sm:basis-0">{nameInput}</div>
                    <div className="min-w-0 flex-1 basis-24 @sm:w-24 @sm:flex-none @sm:basis-auto">{amountInput}</div>
                    <button
                        type="submit"
                        className="h-11 shrink-0 rounded-[3px] bg-board px-3.5 sm:h-10 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer"
                    >
                        Añadir
                    </button>
                </div>
                <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    className="flex min-h-11 items-center gap-1.5 self-start rounded-[3px] text-sm text-hall-700 hover:text-board cursor-pointer sm:min-h-8"
                >
                    {FREQUENCY_LABELS[frequency]}{categoryName && ` · ${categoryName}`} · desde este mes
                    <span className="font-semibold text-board underline underline-offset-2">Más opciones</span>
                </button>
                {errorLine}
            </form>
        );
    }

    return (
        <form
            onSubmit={submit}
            onKeyDown={(e) => e.key === "Escape" && onCancel?.()}
            aria-label={mode === "add" ? "Añadir partida" : `Editar ${initial?.name}`}
            aria-describedby={error ? errorId : undefined}
            className={cn("flex flex-col gap-3", mode === "edit" && "rounded-[4px] bg-hall-100 p-3")}
        >
            <div className="flex flex-wrap items-end gap-2">
                {/* In edit mode too: an item entered with the wrong sign is fixed here, not re-added. */}
                <div role="group" aria-label="Tipo" className="flex h-10 rounded-[3px] border border-hall-300 bg-hall-50 p-0.5">
                    {(["income", "expense"] as const).map((t) => (
                        <button
                            key={t}
                            type="button"
                            aria-pressed={type === t}
                            onClick={() => setType(t)}
                            className={cn(
                                "rounded-[2px] px-3 font-display text-sm font-semibold uppercase tracking-[0.08em] cursor-pointer",
                                type === t ? "bg-board text-board-glyph" : "text-hall-700 hover:text-board",
                            )}
                        >
                            {t === "income" ? "Ingreso" : "Gasto"}
                        </button>
                    ))}
                </div>

                <Field label="Nombre" className="min-w-40 flex-[2_1_10rem]">
                    {nameInput}
                </Field>

                <Field label={`Importe (${currencySymbol})`} className="w-28 flex-[0_0_7rem]">
                    {amountInput}
                </Field>

                <Field label="Frecuencia" className="flex-[1_1_7rem]">
                    <Select value={frequency} onChange={(e) => setFrequency(e.target.value as Frequency)}>
                        {(Object.keys(FREQUENCY_LABELS) as Frequency[]).map((f) => (
                            <option key={f} value={f}>{FREQUENCY_LABELS[f]}</option>
                        ))}
                    </Select>
                </Field>

                <Field label="Categoría" className="flex-[1_1_8rem]">
                    <Select value={effectiveCategory} onChange={(e) => setCategoryId(e.target.value)}>
                        {typeCategories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </Select>
                </Field>
            </div>

            {showDates && (
                <div className="flex flex-wrap items-end gap-2">
                    <Field label={frequency === "once" ? "Mes" : "Desde"} className="flex-[1_1_9rem]">
                        <Select value={startDate} onChange={(e) => setStartDate(e.target.value)}>
                            {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                        </Select>
                    </Field>
                    {frequency !== "once" && (
                        <Field label="Hasta" className="flex-[1_1_9rem]">
                            <Select value={endDate} onChange={(e) => setEndDate(e.target.value)}>
                                <option value="">Sin fecha de fin</option>
                                {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                            </Select>
                        </Field>
                    )}
                </div>
            )}

            {errorLine}
            {mode === "edit" && attention > 0 && !error && (
                <p role="alert" className="text-sm font-medium text-board">
                    Tienes cambios sin guardar en esta partida: guárdalos o cancélalos.
                </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
                <button
                    ref={saveRef}
                    type="submit"
                    className="h-10 rounded-[3px] bg-board px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer"
                >
                    {submitLabel ?? (mode === "add" ? "Añadir" : "Guardar")}
                </button>

                {!showDates && (
                    <button
                        type="button"
                        onClick={() => setShowDates(true)}
                        className="flex h-10 items-center gap-1.5 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                    >
                        <CalendarRange size={16} aria-hidden />
                        Fechas
                        <ChevronDown size={14} aria-hidden />
                    </button>
                )}

                {mode === "add" && onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        className="h-10 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-200 hover:text-board cursor-pointer"
                    >
                        Cancelar
                    </button>
                )}

                {mode === "edit" && (
                    <>
                        <button
                            type="button"
                            onClick={onCancel}
                            className="h-10 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-200 hover:text-board cursor-pointer"
                        >
                            Cancelar
                        </button>
                        {onDuplicate && (
                            <button
                                type="button"
                                onClick={onDuplicate}
                                className="h-10 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-200 hover:text-board cursor-pointer"
                            >
                                Duplicar
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onDelete}
                            className="ml-auto h-10 rounded-[3px] px-3 text-sm font-semibold whitespace-nowrap text-destructive hover:bg-no-funds-wash cursor-pointer"
                        >
                            {deleteLabel}
                        </button>
                    </>
                )}
            </div>
        </form>
    );
};
