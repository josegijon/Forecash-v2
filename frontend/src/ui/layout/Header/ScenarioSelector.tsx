import { useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Check, ChevronDown, Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useActiveScenario, useCashflowStore, useScenarioStore } from "@/store";
import { cn } from "@/ui/utils/cn";

const SECTIONS = ["planificacion", "simulaciones", "proyeccion", "datos"] as const;

type Mode = { kind: "list" } | { kind: "name"; target: "rename" | "new" } | { kind: "confirm-delete" };

interface ScenarioSelectorProps {
    /** "rail": the block under the logo on the black rail. "bar": the mobile top bar. */
    placement: "rail" | "bar";
    /** Called after switching or creating, so the mobile drawer can close. */
    onNavigate?: () => void;
}

/**
 * The active scenario and everything you do with scenarios: switch, rename,
 * duplicate (to try a "what if" without touching your plan), delete, create.
 * Switching keeps the section you are in.
 */
export const ScenarioSelector = ({ placement, onNavigate }: ScenarioSelectorProps) => {
    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState<Mode>({ kind: "list" });
    const [draft, setDraft] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);
    const panelId = useId();

    const scenarios = useScenarioStore((s) => s.scenarios);
    const { addScenario, renameScenario, duplicateScenario, removeScenario } = useScenarioStore.getState();
    const { duplicateScenarioItems, removeAllByScenario } = useCashflowStore.getState();
    const active = useActiveScenario();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const section = SECTIONS.find((s) => pathname.endsWith(`/${s}`)) ?? "planificacion";
    const onRail = placement === "rail";

    const close = () => {
        setOpen(false);
        setMode({ kind: "list" });
    };

    const go = (id: string) => {
        navigate(`/escenario/${id}/${section}`);
        close();
        onNavigate?.();
    };

    const startNaming = (target: "rename" | "new") => {
        setDraft(target === "rename" ? active?.name ?? "" : "");
        setMode({ kind: "name", target });
        requestAnimationFrame(() => inputRef.current?.select());
    };

    const saveName = (e: React.FormEvent) => {
        e.preventDefault();
        const name = draft.trim();
        if (!name || mode.kind !== "name") return;
        if (mode.target === "rename" && active) {
            renameScenario(active.id, name);
            setMode({ kind: "list" });
        } else {
            go(addScenario(name));
        }
    };

    const duplicate = () => {
        if (!active) return;
        const newId = duplicateScenario(active.id);
        if (!newId) return;
        duplicateScenarioItems(active.id, newId);
        toast.success(`Copia creada: «${active.name} (copia)»`, {
            description: "Cambia lo que quieras; tu plan original sigue igual.",
        });
        go(newId);
    };

    const remove = () => {
        if (!active) return;
        const name = active.name;
        const nextId = removeScenario(active.id);
        if (!nextId) return;
        removeAllByScenario(active.id);
        toast.success(`«${name}» eliminado`);
        go(nextId);
    };

    const itemClass = "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-hall-100 cursor-pointer";

    return (
        <div className={cn("relative", onRail ? "px-3" : "min-w-0 flex-1")} onKeyDown={(e) => e.key === "Escape" && close()}>
            <button
                type="button"
                onClick={() => (open ? close() : setOpen(true))}
                aria-expanded={open}
                aria-controls={panelId}
                className={cn(
                    "flex w-full items-center gap-3 rounded-[4px] border px-3 text-left transition-colors cursor-pointer",
                    onRail
                        ? "border-board-line py-2.5 hover:bg-board-line focus-visible:outline-signal"
                        : "h-10 border-hall-300 bg-hall-50 hover:border-hall-500",
                )}
            >
                <span className={cn("flex min-w-0 flex-1", onRail ? "flex-col gap-0.5" : "items-baseline gap-2")}>
                    <span className={cn(
                        "font-display text-xs font-semibold uppercase tracking-[0.12em]",
                        onRail ? "text-board-muted" : "text-hall-700",
                    )}>
                        Escenario
                    </span>
                    <span className={cn(
                        "font-display font-semibold",
                        onRail ? "line-clamp-2 break-words text-[20px] leading-tight text-board-glyph" : "truncate text-[17px] text-board",
                    )}>
                        {active?.name}
                    </span>
                </span>
                <ChevronDown
                    size={18}
                    aria-hidden
                    className={cn("shrink-0 transition-transform", onRail ? "text-board-muted" : "text-hall-700", open && "rotate-180")}
                />
            </button>

            {open && (
                <>
                    <div className="fixed inset-0 z-40" onClick={close} />
                    <div
                        id={panelId}
                        className={cn(
                            "absolute z-50 mt-2 overflow-hidden rounded-[4px] border border-hall-300 bg-hall-50 text-board shadow-[0_8px_24px_-8px_rgb(22_22_22/0.35)]",
                            onRail ? "left-3 w-72" : "left-0 w-72 max-w-[calc(100vw-2rem)]",
                        )}
                    >
                        {mode.kind === "name" && (
                            <form onSubmit={saveName} className="flex flex-col gap-2 p-3">
                                <label className="flex flex-col gap-1">
                                    <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-hall-700">
                                        {mode.target === "rename" ? "Nuevo nombre" : "Nombre del escenario"}
                                    </span>
                                    <input
                                        ref={inputRef}
                                        autoFocus
                                        value={draft}
                                        maxLength={60}
                                        onChange={(e) => setDraft(e.target.value)}
                                        placeholder={mode.target === "new" ? "Me mudo a Valencia" : undefined}
                                        className="h-10 rounded-[3px] border border-hall-300 bg-hall-50 px-3 text-[15px] placeholder:text-hall-700 focus:border-board focus:shadow-[0_0_0_1px_var(--color-board)] focus:outline-none"
                                    />
                                </label>
                                <div className="flex gap-2">
                                    <button
                                        type="submit"
                                        disabled={!draft.trim()}
                                        className="h-9 rounded-[3px] bg-board px-3.5 font-display text-sm font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                                    >
                                        {mode.target === "rename" ? "Guardar" : "Crear"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMode({ kind: "list" })}
                                        className="h-9 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}

                        {mode.kind === "confirm-delete" && (
                            <div className="flex flex-col gap-3 p-3">
                                <p className="text-sm">
                                    ¿Eliminar <b className="font-semibold">«{active?.name}»</b> y todas sus partidas? No se puede deshacer.
                                </p>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        autoFocus
                                        onClick={remove}
                                        className="h-9 rounded-[3px] bg-destructive px-3.5 font-display text-sm font-semibold uppercase tracking-[0.08em] text-board-glyph hover:opacity-90 cursor-pointer"
                                    >
                                        Eliminar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMode({ kind: "list" })}
                                        className="h-9 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        )}

                        {mode.kind === "list" && (
                            <>
                                <ul aria-label="Escenarios" className="max-h-64 overflow-y-auto py-1">
                                    {scenarios.map((s) => {
                                        const isActive = s.id === active?.id;
                                        return (
                                            <li key={s.id}>
                                                <button
                                                    type="button"
                                                    aria-current={isActive || undefined}
                                                    onClick={() => (isActive ? close() : go(s.id))}
                                                    className={cn(itemClass, "justify-between", isActive && "font-semibold")}
                                                >
                                                    <span className="truncate">{s.name}</span>
                                                    {isActive && <Check size={16} aria-hidden className="shrink-0" />}
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>

                                <div className="border-t border-hall-300 py-1">
                                    <button type="button" onClick={() => startNaming("rename")} className={itemClass}>
                                        <Pencil size={15} aria-hidden className="text-hall-700" />
                                        Renombrar
                                    </button>
                                    <button type="button" onClick={duplicate} className={itemClass}>
                                        <Copy size={15} aria-hidden className="text-hall-700" />
                                        Duplicar para probar cambios
                                    </button>
                                    {scenarios.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => setMode({ kind: "confirm-delete" })}
                                            className={cn(itemClass, "text-destructive")}
                                        >
                                            <Trash2 size={15} aria-hidden />
                                            Eliminar
                                        </button>
                                    )}
                                </div>

                                <div className="border-t border-hall-300 py-1">
                                    <button type="button" onClick={() => startNaming("new")} className={cn(itemClass, "font-semibold")}>
                                        <Plus size={16} aria-hidden />
                                        Nuevo escenario
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};
