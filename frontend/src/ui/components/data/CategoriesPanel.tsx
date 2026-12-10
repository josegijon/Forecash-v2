import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ACTION_TOAST_MS } from "@/ui/components/feedback/toastTiming";

import { useCashflowStore, useCategoryStore, type Category } from "@/store";
import { categoryColorClass } from "@/ui/components/planning/categoryColors";
import { cn } from "@/ui/utils/cn";

type Kind = "expense" | "income";

const field =
    "h-10 min-w-0 rounded-[3px] border border-hall-300 bg-hall-50 px-3 text-[15px] text-board transition-colors " +
    "hover:border-hall-500 focus:border-board focus:shadow-[0_0_0_1px_var(--color-board)] focus:outline-none";
const primary =
    "h-10 shrink-0 rounded-[3px] bg-board px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer";
const quiet = "h-10 shrink-0 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer";
const iconButton = "grid h-8 w-8 shrink-0 place-items-center rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer";

/** Moves every item in every scenario from one category to another. */
const moveItems = (fromId: string, toId: string) => {
    const { items, updateItem } = useCashflowStore.getState();
    for (const [scenarioId, list] of Object.entries(items)) {
        for (const item of list) if (item.categoryId === fromId) updateItem(item.id, scenarioId, { categoryId: toId });
    }
};

/**
 * One list of categories with Gastos / Ingresos tabs. Each shows the colour
 * it has on Planificación and how many items use it. Deleting one that is in
 * use asks where its items go, so no item is ever left without a category.
 */
export const CategoriesPanel = () => {
    const categories = useCategoryStore((s) => s.categories);
    const { addCategory, renameCategory, removeCategory } = useCategoryStore.getState();
    const items = useCashflowStore((s) => s.items);

    const [kind, setKind] = useState<Kind>("expense");
    const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
    const [deleting, setDeleting] = useState<{ id: string; to: string } | null>(null);
    const [newName, setNewName] = useState("");
    const [problem, setProblem] = useState<string>();

    const usage = useMemo(() => {
        const byCategory = new Map<string, string[]>();
        for (const list of Object.values(items)) {
            for (const item of list) byCategory.set(item.categoryId, [...(byCategory.get(item.categoryId) ?? []), item.name]);
        }
        return byCategory;
    }, [items]);

    const list = categories.filter((c) => c.type === kind);
    const nameTaken = (name: string, exceptId?: string) =>
        list.some((c) => c.id !== exceptId && c.name.toLowerCase() === name.trim().toLowerCase());

    const switchKind = (k: Kind) => {
        setKind(k);
        setEditing(null);
        setDeleting(null);
        setProblem(undefined);
    };

    const add = (e: React.FormEvent) => {
        e.preventDefault();
        const name = newName.trim();
        if (!name) return;
        if (nameTaken(name)) return setProblem(`Ya tienes una categoría «${name}».`);
        addCategory(name, kind);
        setNewName("");
        setProblem(undefined);
    };

    const saveRename = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing) return;
        const name = editing.name.trim();
        if (!name) return;
        if (nameTaken(name, editing.id)) return setProblem(`Ya tienes una categoría «${name}».`);
        renameCategory(editing.id, name);
        setEditing(null);
        setProblem(undefined);
    };

    const startDelete = (cat: Category) => {
        setEditing(null);
        if (!usage.get(cat.id)?.length) {
            removeCategory(cat.id);
            toast(`Categoría «${cat.name}» borrada`, { duration: ACTION_TOAST_MS, action: { label: "Deshacer", onClick: () => addCategory(cat.name, cat.type) } });
            return;
        }
        const firstOther = list.find((c) => c.id !== cat.id);
        setDeleting({ id: cat.id, to: firstOther?.id ?? "" });
    };

    const confirmDelete = (cat: Category) => {
        if (!deleting?.to) return;
        const target = list.find((c) => c.id === deleting.to);
        moveItems(cat.id, deleting.to);
        removeCategory(cat.id);
        setDeleting(null);
        toast.success(`Categoría «${cat.name}» borrada`, { description: `Sus partidas pasan a «${target?.name}».` });
    };

    const usedBy = (names: string[]) =>
        names.length <= 2 ? names.join(" y ") : `${names.slice(0, 2).join(", ")} y ${names.length - 2} más`;

    return (
        <section aria-labelledby="categories-title" className="rounded-md bg-hall-50 px-5 py-5 md:px-7 md:py-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="categories-title" className="font-display text-2xl font-bold uppercase tracking-[0.04em]">Categorías</h2>
                <div role="tablist" aria-label="Tipo de categoría" className="flex rounded-[3px] border border-hall-300 p-0.5">
                    {(["expense", "income"] as const).map((k) => (
                        <button
                            key={k}
                            type="button"
                            role="tab"
                            aria-selected={kind === k}
                            onClick={() => switchKind(k)}
                            className={cn(
                                "h-8 rounded-[2px] px-3 font-display text-sm font-semibold uppercase tracking-[0.1em] cursor-pointer",
                                kind === k ? "bg-board text-board-glyph" : "text-hall-700 hover:text-board",
                            )}
                        >
                            {k === "expense" ? "Gastos" : "Ingresos"}
                        </button>
                    ))}
                </div>
            </div>

            <ul className="mt-4 flex flex-col" role="tabpanel" aria-label={kind === "expense" ? "Categorías de gastos" : "Categorías de ingresos"}>
                {list.map((cat) => {
                    const names = usage.get(cat.id) ?? [];
                    const isEditing = editing?.id === cat.id;
                    const isDeleting = deleting?.id === cat.id;
                    return (
                        <li key={cat.id} className="border-b border-hall-300 py-2.5 last:border-b-0">
                            {isEditing ? (
                                <form onSubmit={saveRename} className="flex flex-wrap items-center gap-2">
                                    <input
                                        autoFocus
                                        aria-label={`Nuevo nombre para ${cat.name}`}
                                        value={editing.name}
                                        maxLength={40}
                                        onChange={(e) => { setEditing({ id: cat.id, name: e.target.value }); setProblem(undefined); }}
                                        onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                                        className={cn(field, "flex-1")}
                                    />
                                    <button type="submit" className={primary}>Guardar</button>
                                    <button type="button" onClick={() => setEditing(null)} className={quiet}>Cancelar</button>
                                </form>
                            ) : (
                                <div className="flex items-center gap-3">
                                    <span aria-hidden className={cn("h-3.5 w-3.5 shrink-0 rounded-[2px]", categoryColorClass(cat.id, categories))} />
                                    <span className="min-w-0 flex-1 truncate font-semibold">{cat.name}</span>
                                    <span className="shrink-0 text-sm text-hall-700">
                                        {names.length === 0 ? "sin usar" : `${names.length} ${names.length === 1 ? "partida" : "partidas"}`}
                                    </span>
                                    <button type="button" onClick={() => { setDeleting(null); setEditing({ id: cat.id, name: cat.name }); }} aria-label={`Renombrar ${cat.name}`} className={iconButton}>
                                        <Pencil size={16} aria-hidden />
                                    </button>
                                    <button type="button" onClick={() => startDelete(cat)} aria-label={`Borrar ${cat.name}`} className={iconButton}>
                                        <Trash2 size={16} aria-hidden />
                                    </button>
                                </div>
                            )}

                            {isDeleting && (
                                <div role="alertdialog" aria-label={`Borrar ${cat.name}`} className="mt-2.5 flex flex-col gap-2 rounded-[3px] border border-hall-300 bg-hall-100/60 p-3">
                                    <p className="text-sm">
                                        <span className="font-semibold">{usedBy(names)}</span> {names.length === 1 ? "usa" : "usan"} «{cat.name}».
                                        {list.length > 1 ? " ¿A cuál las paso?" : ` Es tu única categoría de ${kind === "expense" ? "gastos" : "ingresos"}: crea otra antes de borrarla.`}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {list.length > 1 && (
                                            <>
                                                <select
                                                    aria-label="Categoría a la que mover sus partidas"
                                                    value={deleting.to}
                                                    onChange={(e) => setDeleting({ id: cat.id, to: e.target.value })}
                                                    className={cn(field, "cursor-pointer")}
                                                >
                                                    {list.filter((c) => c.id !== cat.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                </select>
                                                <button
                                                    type="button"
                                                    onClick={() => confirmDelete(cat)}
                                                    className="h-10 shrink-0 rounded-[3px] bg-destructive px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-white hover:opacity-90 cursor-pointer"
                                                >
                                                    Mover y borrar
                                                </button>
                                            </>
                                        )}
                                        <button type="button" onClick={() => setDeleting(null)} className={quiet}>Cancelar</button>
                                    </div>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>

            <form onSubmit={add} className="mt-3 flex flex-wrap items-center gap-2 border-t-2 border-dashed border-hall-300 pt-4">
                <input
                    aria-label={`Nueva categoría de ${kind === "expense" ? "gastos" : "ingresos"}`}
                    placeholder={kind === "expense" ? "Nueva categoría de gastos" : "Nueva categoría de ingresos"}
                    value={newName}
                    maxLength={40}
                    onChange={(e) => { setNewName(e.target.value); setProblem(undefined); }}
                    className={cn(field, "flex-1 placeholder:text-hall-700")}
                />
                <button type="submit" className={cn(primary, "inline-flex items-center gap-1.5")}>
                    <Plus size={16} aria-hidden />
                    Añadir
                </button>
            </form>
            {problem && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{problem}</p>}
        </section>
    );
};
