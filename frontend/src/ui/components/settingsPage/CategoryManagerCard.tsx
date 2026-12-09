import { useState } from "react";
import { PlusCircle, Pencil, Trash2, Check, X, Tag } from "lucide-react";
import type { Category } from "@/store";
import { useCashflowStore } from "@/store";
import { Button } from "@/ui/primitives/Button";
import { IconButton } from "@/ui/primitives/IconButton";
import { Input } from "@/ui/primitives/Input";

interface CategoryManagerCardProps {
    type: "expense" | "income";
    categories: Category[];
    onAdd: (name: string) => void;
    onRename: (id: string, name: string) => void;
    onDelete: (id: string) => void;
}

const SUGGESTIONS: Record<"expense" | "income", string[]> = {
    expense: ["Alquiler", "Suscripciones", "Alimentación"],
    income: ["Salario", "Freelance", "Ingresos extra"],
};

export const CategoryManagerCard = ({
    type,
    categories,
    onAdd,
    onRename,
    onDelete,
}: CategoryManagerCardProps) => {
    const [newName, setNewName] = useState("");
    const [inputError, setInputError] = useState<string | null>(null);
    const [rawEditingId, setEditingId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState("");
    const [editError, setEditError] = useState<string | null>(null);
    const [rawPendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

    const allItemsMap = useCashflowStore((s) => s.items);

    const itemCountByCategory = (catId: string) =>
        Object.values(allItemsMap).reduce(
            (acc, scenarioItems) =>
                acc + scenarioItems.filter((item) => item.categoryId === catId).length,
            0
        );

    // Si la categoría desaparece (borrado, importación…) se descarta el estado en curso.
    const exists = (id: string | null) => id !== null && categories.some((c) => c.id === id);
    const editingId = exists(rawEditingId) ? rawEditingId : null;
    const pendingDeleteId = exists(rawPendingDeleteId) ? rawPendingDeleteId : null;

    const isExpense = type === "expense";
    const accentText = isExpense ? "text-chart-line" : "text-success";
    const accentBg = isExpense ? "bg-chart-fill" : "bg-success/10";
    const dotColor = isExpense ? "bg-chart-line" : "bg-success";
    const title = isExpense ? "Gastos" : "Ingresos";

    const handleAdd = (name = newName) => {
        const trimmed = name.trim();
        if (!trimmed) {
            setInputError("El nombre no puede estar vacío");
            return;
        }
        const duplicate = categories.some(
            (c) => c.name.toLowerCase() === trimmed.toLowerCase()
        );
        if (duplicate) {
            setInputError("Ya existe esta categoría");
            return;
        }
        onAdd(trimmed);
        setNewName("");
        setInputError(null);
    };

    const startEditing = (cat: Category) => {
        setPendingDeleteId(null);
        setEditError(null);
        setEditingId(cat.id);
        setEditingName(cat.name);
    };

    const confirmEdit = () => {
        if (editingId === null) return;
        const trimmed = editingName.trim();
        if (!trimmed) {
            setEditError("El nombre no puede estar vacío");
            return;
        }
        const duplicate = categories.some(
            (c) => c.id !== editingId && c.name.toLowerCase() === trimmed.toLowerCase()
        );
        if (duplicate) {
            setEditError("Ya existe esta categoría");
            return;
        }
        onRename(editingId, trimmed);
        cancelEdit();
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditError(null);
    };

    const requestDelete = (id: string) => {
        cancelEdit();
        setPendingDeleteId(id);
    };

    const confirmDelete = (id: string) => {
        onDelete(id);
        setPendingDeleteId(null);
    };

    const cancelDelete = () => setPendingDeleteId(null);

    return (
        <div className="flex flex-col gap-0 rounded-2xl border border-border/40 bg-card text-card-foreground shadow-sm overflow-hidden">

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
                <div className="flex items-center gap-2.5">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${accentBg}`}>
                        <Tag size={12} className={accentText} />
                    </div>
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        {title}
                    </span>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${accentBg} ${accentText} tabular-nums`}>
                    {categories.length}
                </span>
            </div>

            {/* Lista */}
            <div className="flex-1">
                {categories.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-8 px-5 text-center">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${accentBg}`}>
                            <Tag size={16} className={accentText} />
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed max-w-55">
                            Las categorías organizan tus {isExpense ? "gastos" : "ingresos"}.
                            Añade al menos una para empezar.
                        </p>
                        <div className="flex flex-wrap justify-center gap-1.5">
                            {SUGGESTIONS[type].map((s) => (
                                <button
                                    key={s}
                                    onClick={() => handleAdd(s)}
                                    className={`text-xs font-semibold px-2.5 py-1 rounded-full border transition-all cursor-pointer ${accentBg} ${accentText} border-current/20 hover:opacity-75`}
                                >
                                    + {s}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <ul>
                        {categories.map((cat, i) => {
                            const affectedCount = itemCountByCategory(cat.id);
                            const isPendingDelete = pendingDeleteId === cat.id;

                            return (
                                <li
                                    key={cat.id}
                                    className={`flex flex-col px-5 py-3 transition-colors ${isPendingDelete ? "bg-destructive/5" : "hover:bg-muted/30"} ${i < categories.length - 1 ? "border-b border-border/40" : ""}`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                                            {editingId === cat.id ? (
                                                <Input
                                                    variant="settings"
                                                    id={`edit-cat-${cat.id}`}
                                                    aria-label={`Nombre de la categoría de ${isExpense ? "gasto" : "ingreso"}`}
                                                    value={editingName}
                                                    onChange={(e) => { setEditingName(e.target.value); setEditError(null); }}
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter") confirmEdit();
                                                        if (e.key === "Escape") cancelEdit();
                                                    }}
                                                    autoFocus
                                                    error={!!editError}
                                                />
                                            ) : (
                                                <span className="text-sm font-medium text-foreground truncate">
                                                    {cat.name}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                            {editingId === cat.id ? (
                                                <>
                                                    <IconButton onClick={confirmEdit} aria-label={`Confirmar edición de ${cat.name}`} tone="success">
                                                        <Check size={13} />
                                                    </IconButton>
                                                    <IconButton onClick={cancelEdit} aria-label="Cancelar edición">
                                                        <X size={13} />
                                                    </IconButton>
                                                </>
                                            ) : isPendingDelete ? (
                                                <>
                                                    <IconButton onClick={() => confirmDelete(cat.id)} aria-label={`Confirmar eliminación de ${cat.name}`} tone="destructive">
                                                        <Check size={13} />
                                                    </IconButton>
                                                    <IconButton onClick={cancelDelete} aria-label="Cancelar eliminación">
                                                        <X size={13} />
                                                    </IconButton>
                                                </>
                                            ) : (
                                                <>
                                                    <IconButton onClick={() => startEditing(cat)} aria-label={`Editar categoría ${cat.name}`}>
                                                        <Pencil size={13} />
                                                    </IconButton>
                                                    <IconButton onClick={() => requestDelete(cat.id)} aria-label={`Eliminar categoría ${cat.name}`} tone="ghost-destructive">
                                                        <Trash2 size={13} />
                                                    </IconButton>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {editingId === cat.id && editError && (
                                        <p className="text-xs text-destructive font-medium ml-4.5 mt-1">{editError}</p>
                                    )}

                                    {isPendingDelete && affectedCount > 0 && (
                                        <p className="text-xs text-badge-warning-fg ml-4.5 mt-1 font-medium">
                                            ⚠ {affectedCount} {affectedCount === 1 ? "ítem pasará" : "ítems pasarán"} a «Sin categoría»
                                        </p>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            {/* Input nueva categoría */}
            <div className="px-5 py-4 border-t border-border/40 bg-background/50">
                <div className="flex items-center gap-2">
                    <input
                        id={`new-cat-${type}`}
                        aria-label={`Nombre de la nueva categoría de ${isExpense ? "gasto" : "ingreso"}`}
                        value={newName}
                        onChange={(e) => { setNewName(e.target.value); setInputError(null); }}
                        onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                        placeholder="Nueva categoría…"
                        className={`flex h-9 w-full rounded-xl border bg-background px-3 py-2 text-sm
                            ring-offset-background placeholder:text-muted-foreground
                            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1
                            disabled:cursor-not-allowed disabled:opacity-50 text-foreground
                            transition-colors
                            ${inputError ? "border-destructive/60" : "border-border"}`}
                    />
                    <Button
                        size="sm"
                        onClick={() => handleAdd()}
                        disabled={!newName.trim()}
                        aria-label="Añadir categoría"
                    >
                        <PlusCircle size={14} />
                        Añadir
                    </Button>
                </div>
                {inputError && (
                    <p className="text-xs text-destructive font-medium pl-1 mt-1.5">{inputError}</p>
                )}
            </div>

        </div>
    );
};
