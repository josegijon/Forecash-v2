import { useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { ChevronDown, Plus } from "lucide-react";
import { toast } from "sonner";

import { useActiveScenario, useCashflowStore, useScenarioStore } from "@/store";
import { cn } from "@/ui/utils/cn";

const SECTIONS = ["planificacion", "simulaciones", "proyeccion", "datos"] as const;

type Mode = { kind: "list" } | { kind: "name"; target: "rename" | "new" } | { kind: "confirm-delete" };

interface ScenarioSelectorProps {
    /** "rail": the block under the logo on the black rail. "bar": the mobile black top bar. */
    placement: "rail" | "bar";
}

/**
 * The active scenario and everything you do with scenarios: switch, rename,
 * duplicate (to try a "what if" without touching your plan), delete, create.
 * Switching keeps the section you are in.
 */
export const ScenarioSelector = ({ placement }: ScenarioSelectorProps) => {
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
        toast.success(`«${name}» borrado`);
        go(nextId);
    };

    const labelClass = "font-display text-xs font-semibold uppercase tracking-[0.12em] text-board-muted";
    const keyClass =
        "h-10 rounded-[3px] border border-board-line px-2 font-display text-sm font-semibold uppercase tracking-[0.06em] text-board-glyph hover:bg-board-line cursor-pointer focus-visible:outline-signal";
    const quietClass =
        "h-10 rounded-[3px] px-3 text-sm font-semibold text-board-muted hover:bg-board-line hover:text-board-glyph cursor-pointer focus-visible:outline-signal";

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
                        ? "py-2.5 hover:bg-board-line focus-visible:outline-signal"
                        : "h-10 active:bg-board-line focus-visible:outline-signal",
                    open ? "border-signal" : "border-board-line",
                )}
            >
                <span className={cn("flex min-w-0 flex-1", onRail ? "flex-col gap-0.5" : "items-baseline gap-2")}>
                    <span className={cn(
                        "font-display text-xs font-semibold uppercase tracking-[0.12em]",
                        "text-board-muted",
                    )}>
                        Escenario
                    </span>
                    <span className={cn(
                        "font-display font-semibold",
                        onRail ? "line-clamp-2 break-words text-[20px] leading-tight text-board-glyph" : "truncate text-[18px] text-board-glyph",
                    )}>
                        {active?.name}
                    </span>
                </span>
                <ChevronDown
                    size={18}
                    aria-hidden
                    className={cn("shrink-0 transition-transform", "text-board-muted", open && "rotate-180")}
                />
            </button>

            {open && (
                <>
                    {/* Mobile: the page behind dims below the header. Rail: a plain click-away layer. */}
                    <div className={cn("fixed inset-0 z-40", !onRail && "top-15 bg-board/60")} onClick={close} />
                    <div
                        id={panelId}
                        className={cn(
                            "z-50 bg-board text-board-glyph",
                            onRail
                                ? "absolute left-3 mt-1 w-72 rounded-[4px] border border-board-line"
                                : "fixed inset-x-0 top-15 max-h-[calc(100dvh-60px)] overflow-y-auto border-t border-board-line",
                        )}
                    >
                        <div className={cn(!onRail && "mx-auto max-w-[640px]")}>
                            {mode.kind === "name" && (
                                <form onSubmit={saveName} className="flex flex-col gap-3 p-4">
                                    <label className="flex flex-col gap-1.5">
                                        <span className={labelClass}>
                                            {mode.target === "rename" ? "Nuevo nombre" : "Nombre del escenario"}
                                        </span>
                                        {/* 16px: below that, iOS zooms the page when the field takes focus. */}
                                        <input
                                            ref={inputRef}
                                            autoFocus
                                            value={draft}
                                            maxLength={60}
                                            onChange={(e) => setDraft(e.target.value)}
                                            placeholder={mode.target === "new" ? "Me mudo a Valencia" : undefined}
                                            className="h-11 rounded-[3px] border border-board-line bg-board px-3 text-[16px] text-board-glyph caret-board-glyph placeholder:text-board-muted focus:border-signal focus:shadow-[0_0_0_1px_var(--color-signal)] focus:outline-none"
                                        />
                                    </label>
                                    <div className="flex gap-2">
                                        <button
                                            type="submit"
                                            disabled={!draft.trim()}
                                            className="h-10 rounded-[3px] bg-signal px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board hover:bg-board-glyph disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-signal"
                                        >
                                            {mode.target === "rename" ? "Guardar" : "Crear"}
                                        </button>
                                        <button type="button" onClick={() => setMode({ kind: "list" })} className={quietClass}>
                                            Cancelar
                                        </button>
                                    </div>
                                </form>
                            )}

                            {mode.kind === "confirm-delete" && (
                                <div className="flex flex-col gap-3 p-4">
                                    <p className="text-[15px] leading-snug">
                                        ¿Borrar <b className="font-semibold">«{active?.name}»</b> y todas sus partidas? No se puede deshacer.
                                    </p>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            autoFocus
                                            onClick={remove}
                                            className="h-10 rounded-[3px] bg-destructive px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:opacity-90 cursor-pointer focus-visible:outline-signal"
                                        >
                                            Borrar
                                        </button>
                                        <button type="button" onClick={() => setMode({ kind: "list" })} className={quietClass}>
                                            Cancelar
                                        </button>
                                    </div>
                                </div>
                            )}

                            {mode.kind === "list" && (
                                <>
                                    <p className={cn(labelClass, "px-4 pt-3 pb-1.5")} id={`${panelId}-list`}>
                                        Tus escenarios
                                    </p>
                                    <ul aria-labelledby={`${panelId}-list`} className="max-h-[min(40dvh,288px)] overflow-y-auto border-t border-board-line">
                                        {scenarios.map((s) => {
                                            const isActive = s.id === active?.id;
                                            return (
                                                <li key={s.id} className="border-b border-board-line">
                                                    <button
                                                        type="button"
                                                        aria-current={isActive || undefined}
                                                        onClick={() => (isActive ? close() : go(s.id))}
                                                        className={cn(
                                                            "flex w-full items-center gap-3 px-4 py-3 text-left font-display text-[18px] font-semibold leading-tight cursor-pointer focus-visible:outline-signal focus-visible:-outline-offset-2",
                                                            isActive ? "text-board-glyph" : "text-board-muted hover:bg-board-line hover:text-board-glyph",
                                                        )}
                                                    >
                                                        <span aria-hidden className={cn("h-5 w-1.5 shrink-0 rounded-[1px]", isActive ? "bg-signal" : "bg-board-line")} />
                                                        <span className="min-w-0 flex-1 truncate">{s.name}</span>
                                                        {isActive && (
                                                            <span className="shrink-0 text-xs tracking-[0.12em] text-signal uppercase">En uso</span>
                                                        )}
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>

                                    <div className={cn("grid gap-1.5 px-4 pt-3", scenarios.length > 1 ? "grid-cols-3" : "grid-cols-2")}>
                                        <button type="button" onClick={() => startNaming("rename")} className={keyClass}>
                                            Renombrar
                                        </button>
                                        <button type="button" onClick={duplicate} className={keyClass}>
                                            Duplicar
                                        </button>
                                        {scenarios.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => setMode({ kind: "confirm-delete" })}
                                                className={cn(keyClass, "text-no-funds-on-board")}
                                            >
                                                Borrar
                                            </button>
                                        )}
                                    </div>

                                    <div className="px-4 pt-1.5 pb-4">
                                        <button
                                            type="button"
                                            onClick={() => startNaming("new")}
                                            className="flex h-11 w-full items-center justify-center gap-2 rounded-[3px] bg-signal font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board hover:bg-board-glyph cursor-pointer focus-visible:outline-signal"
                                        >
                                            <Plus size={16} aria-hidden strokeWidth={2.5} />
                                            Nuevo escenario
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};
