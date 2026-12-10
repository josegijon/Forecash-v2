import { useRef, useState } from "react";
import { toast } from "sonner";
import { ACTION_TOAST_MS } from "@/ui/components/feedback/toastTiming";

import { isActiveMonth, parseISODate, type CashflowItem } from "@core";

import { useCashflowStore, type Category } from "@/store";
import { FREQUENCY_LABELS } from "@/ui/utils/frequencyLabels";
import { cn } from "@/ui/utils/cn";
import { categoryColorClass } from "./categoryColors";
import { ItemEditor, type ItemDraft } from "./ItemEditor";
import { MONTH_NAMES, type SplitSegment } from "./usePlanningModel";
import { EuroSplit } from "./EuroSplit";
import { money, signedMoney, spokenMoney } from "./money";

/** Whole euros unless the amount has cents. */
const cents = (n: number) => (n % 1 === 0 ? 0 : 2);

/** Focus a row's button, or the add row's first field when it is gone. */
const focusRow = (id: string | undefined) =>
    requestAnimationFrame(() => {
        const row = id && document.querySelector<HTMLButtonElement>(`[data-item-id="${id}"]`);
        (row || document.querySelector<HTMLInputElement>('form[aria-label="Añadir partida"] input:not([type=hidden])'))?.focus();
    });

type Filter = "all" | "income" | "expense";

const FILTERS: { key: Filter; label: string }[] = [
    { key: "all", label: "Todas" },
    { key: "income", label: "Ingresos" },
    { key: "expense", label: "Gastos" },
];

const monthLabel = (iso: string) => {
    const { year, month } = parseISODate(iso);
    return `${MONTH_NAMES[month].slice(0, 3)} ${year}`;
};

const describe = (item: CashflowItem, categoryName: string) => {
    const parts = [categoryName, FREQUENCY_LABELS[item.frequency]];
    if (item.frequency === "once") parts.push(monthLabel(item.startDate));
    else if (item.endDate) parts.push(`hasta ${monthLabel(item.endDate)}`);
    return parts.join(" · ");
};

interface ItemsPanelProps {
    scenarioId: string;
    items: CashflowItem[];
    categories: Category[];
    currencySymbol: string;
    income: number;
    expenses: number;
    split: SplitSegment[];
    monthName: string;
    isEmpty: boolean;
    /** The month browsed in the band, when it is not the current one: items that don't land in it recede. */
    browsing?: { year: number; month: number };
}

export const ItemsPanel = ({
    scenarioId,
    items,
    categories,
    currencySymbol,
    income,
    expenses,
    split,
    monthName,
    isEmpty,
    browsing,
}: ItemsPanelProps) => {
    const [filter, setFilter] = useState<Filter>("all");
    const [editingId, setEditingId] = useState<string | null>(null);
    // The open editor has unsaved changes: another row won't open over it.
    const dirty = useRef(false);
    // Bumped to make the open editor ask for "Guardar" or "Cancelar".
    const [attention, setAttention] = useState(0);

    const openEditor = (id: string) => {
        if (editingId && editingId !== id && dirty.current) return setAttention((n) => n + 1);
        dirty.current = false;
        setAttention(0);
        setEditingId(id);
    };

    const closeEditor = (id: string) => {
        dirty.current = false;
        setAttention(0);
        setEditingId(null);
        focusRow(id);
    };

    const addItem = useCashflowStore((s) => s.addItem);
    const updateItem = useCashflowStore((s) => s.updateItem);
    const removeItem = useCashflowStore((s) => s.removeItem);

    const visible = items
        .filter((i) => filter === "all" || i.type === filter)
        .sort((a, b) => (a.type === b.type ? b.amount - a.amount : a.type === "income" ? -1 : 1));

    const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? "Sin categoría";

    const handleAdd = (draft: ItemDraft) => addItem({ ...draft, scenarioId });

    const handleUpdate = (item: CashflowItem, draft: ItemDraft) => {
        // Clear an end date the editor dropped; updateItem merges.
        updateItem(item.id, scenarioId, { ...draft, endDate: draft.endDate });
        closeEditor(item.id);
    };

    const handleDuplicate = (item: CashflowItem) => {
        const { id: _id, ...rest } = item;
        void _id;
        const copy = addItem({ ...rest, name: `${item.name} (copia)` });
        dirty.current = false;
        setAttention(0);
        // Straight into the copy, to change what differs.
        setEditingId(copy ?? null);
        if (!copy) focusRow(item.id);
    };

    const handleDelete = (item: CashflowItem) => {
        const index = visible.findIndex((i) => i.id === item.id);
        const next = visible[index + 1] ?? visible[index - 1];
        removeItem(item.id, scenarioId);
        dirty.current = false;
        setEditingId(null);
        focusRow(next?.id);
        const { id: _id, ...rest } = item;
        void _id;
        toast.success(`«${item.name}» borrada`, {
            duration: ACTION_TOAST_MS,
            action: { label: "Deshacer", onClick: () => addItem(rest) },
        });
    };

    return (
        <section aria-labelledby="items-title" className="flex flex-col gap-4 rounded-md bg-hall-50 px-5 py-5 md:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="items-title" className="font-display text-2xl font-bold uppercase tracking-[0.06em]">
                    Partidas
                </h2>
                {!isEmpty && (
                    <div role="group" aria-label="Filtrar partidas" className="flex rounded-[3px] bg-hall-200 p-0.5">
                        {FILTERS.map(({ key, label }) => (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={filter === key}
                                onClick={() => setFilter(key)}
                                className={cn(
                                    "rounded-[2px] px-3 py-2.5 font-display text-sm sm:py-1.5 font-semibold uppercase tracking-[0.08em] cursor-pointer",
                                    filter === key ? "bg-board text-board-glyph" : "text-hall-700 hover:text-board",
                                )}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {isEmpty ? (
                <p className="max-w-[46ch] text-[15px] leading-relaxed text-hall-700">
                    Todavía no hay partidas.
                </p>
            ) : (
                <ul className="flex flex-col">
                    {visible.map((item) =>
                        editingId === item.id ? (
                            <li key={item.id} className="py-2">
                                <ItemEditor
                                    mode="edit"
                                    initial={item}
                                    categories={categories}
                                    currencySymbol={currencySymbol}
                                    attention={attention}
                                    onDirtyChange={(d) => { dirty.current = d; }}
                                    onSubmit={(draft) => handleUpdate(item, draft)}
                                    onCancel={() => closeEditor(item.id)}
                                    onDelete={() => handleDelete(item)}
                                    onDuplicate={() => handleDuplicate(item)}
                                />
                            </li>
                        ) : (
                            <li key={item.id} className="border-b border-hall-200 last:border-b-0">
                                {(() => {
                                    const description = describe(item, categoryName(item.categoryId));
                                    const shown = item.type === "income" ? signedMoney(item.amount, currencySymbol, cents(item.amount)) : money(-item.amount, currencySymbol, cents(item.amount));
                                    // While browsing another month, items that don't land in it recede.
                                    const away = browsing && !isActiveMonth({ item, year: browsing.year, month: browsing.month });
                                    return (
                                <button
                                    type="button"
                                    data-item-id={item.id}
                                    onClick={() => openEditor(item.id)}
                                    aria-label={`Editar ${item.name}: ${item.type === "income" ? "ingreso" : "gasto"} de ${spokenMoney(item.amount, currencySymbol)}, ${description}${away ? `. No entra en ${monthName}` : ""}`}
                                    className={cn(
                                        "flex w-full items-center gap-3 rounded-[3px] px-1 py-2.5 text-left hover:bg-hall-100 cursor-pointer",
                                        away && "opacity-45 hover:opacity-100",
                                    )}
                                >
                                    <span
                                        aria-hidden
                                        className={cn("h-3.5 w-3.5 shrink-0 rounded-[2px]", categoryColorClass(item.categoryId, categories))}
                                    />
                                    <span className="flex min-w-0 flex-1 flex-col">
                                        <span className="truncate text-[15px] font-semibold">{item.name}</span>
                                        <span className="line-clamp-2 text-[13px] leading-snug text-hall-700">
                                            {description}
                                        </span>
                                    </span>
                                    <span className={cn(
                                        "shrink-0 font-display text-xl font-semibold",
                                        item.type === "income" && "text-on-time",
                                    )}>
                                        {shown}
                                    </span>
                                </button>
                                    );
                                })()}
                            </li>
                        ),
                    )}
                    {visible.length === 0 && (
                        <li className="py-4 text-[15px] text-hall-700">
                            No hay {filter === "income" ? "ingresos" : "gastos"} todavía.
                        </li>
                    )}
                </ul>
            )}

            <div className="border-t-2 border-dashed border-hall-300 pt-4">
                <ItemEditor
                    key={filter}
                    mode="add"
                    compact={!isEmpty}
                    categories={categories}
                    currencySymbol={currencySymbol}
                    defaultType={filter === "income" || (isEmpty && filter === "all") ? "income" : "expense"}
                    takenNames={items.map((i) => i.name)}
                    onSubmit={handleAdd}
                />
            </div>

            {income + expenses > 0 && (
                <EuroSplit income={income} expenses={expenses} split={split} currencySymbol={currencySymbol} monthName={monthName} />
            )}
        </section>
    );
};
