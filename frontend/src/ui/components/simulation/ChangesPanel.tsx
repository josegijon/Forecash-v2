import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Pencil, Plus, X } from "lucide-react";
import { toast } from "sonner";

import type { CashflowItem } from "@core";

import { useCashflowStore, useScenarioStore } from "@/store";
import { StatusPlate } from "@/ui/components/board/StatusPlate";
import { ACTION_TOAST_MS } from "@/ui/components/feedback/toastTiming";
import { categoryColorClass } from "@/ui/components/planning/categoryColors";
import { ItemEditor } from "@/ui/components/planning/ItemEditor";
import { money, signedMoney } from "@/ui/components/planning/money";
import { FREQUENCY_LABELS } from "@/ui/utils/frequencyLabels";
import { cn } from "@/ui/utils/cn";
import type { Change } from "./changes";
import { ChangeEditor } from "./ChangeEditor";
import { describeChange, monthOf } from "./describeChange";
import { useSimulationDraft } from "./useSimulationDraft";
import type { ChangeLine, SimulationModel } from "./useSimulationModel";

type Mode =
    | { kind: "idle" }
    | { kind: "pick" }
    | { kind: "item"; itemId: string }
    | { kind: "new" }
    | { kind: "added"; id: string }
    | { kind: "save" };

const primary =
    "inline-flex h-11 items-center gap-2 rounded-[3px] bg-board px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer sm:h-10";
const quiet =
    "inline-flex h-11 items-center gap-1.5 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer sm:h-10";
const outline =
    "inline-flex h-11 items-center gap-1.5 rounded-[3px] border border-hall-500 px-3 text-sm font-semibold text-board hover:border-board hover:bg-hall-100 cursor-pointer sm:h-10";
const iconKey =
    "grid h-11 w-11 shrink-0 place-items-center rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer sm:h-8 sm:w-8";
const caps = "font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700";

/** The colour of an effect: more is good news, less is just less (red is for running out). */
const effectTone = (n: number) => (n > 0 ? "text-on-time" : n < 0 ? "text-board" : "text-hall-700");

/** A name for the scenario a test is saved as, from what was tried: "Ejemplo · Alquiler 950 €". */
const suggestName = (scenarioName: string, lines: ChangeLine[], currencySymbol: string) => {
    const what = (l: ChangeLine) => {
        const c = l.change;
        if (c.kind === "add") return `con ${c.item.name}`;
        const name = l.item?.name ?? "";
        if (c.kind === "remove") return `sin ${name}`;
        if (c.amount !== undefined) return `${name} ${money(c.amount, currencySymbol, 0)}`;
        if (c.startDate !== undefined) return `${name} ${monthOf(c.startDate)}`;
        return `${name} hasta ${monthOf(c.endDate ?? undefined)}`;
    };
    const first = what(lines[0]);
    const rest = lines.length > 1 ? ` y ${lines.length - 1} más` : "";
    return `${scenarioName} · ${first}${rest}`.slice(0, 60);
};

/**
 * The test bench: what is being tried on the plan, each change with its
 * own effect at the destination, and what to do with the result. Every
 * way out can be undone; focus always lands somewhere sensible.
 */
export const ChangesPanel = ({ model }: { model: SimulationModel }) => {
    const { scenarioId, scenarioName, items, categories, currencySymbol, lines, simItems, difference, destinationLabel, lowest } = model;
    const [mode, setMode] = useState<Mode>({ kind: "idle" });
    const [saveName, setSaveName] = useState("");
    const [saved, setSaved] = useState<{ id: string; name: string } | null>(null);
    const navigate = useNavigate();
    const panelRef = useRef<HTMLElement>(null);
    const focusNext = useRef<string | null>(null);

    const { put, drop, clear, restore } = useSimulationDraft.getState();
    const draft = useSimulationDraft((s) => s.byScenario[scenarioId]);
    const scenarios = useScenarioStore((s) => s.scenarios);

    // After a panel closes, put focus back where the user was (a line, or "Probar un cambio").
    useEffect(() => {
        const target = focusNext.current;
        if (!target || mode.kind !== "idle") return;
        focusNext.current = null;
        const el =
            panelRef.current?.querySelector<HTMLElement>(`[data-focus="${target}"]`) ??
            panelRef.current?.querySelector<HTMLElement>(`[data-focus="trigger"]`);
        el?.focus();
    }, [mode, lines]);

    const close = (focus: string = "trigger") => {
        focusNext.current = focus;
        setMode({ kind: "idle" });
    };
    const changeFor = (key: string) => lines.find((l) => l.key === key)?.change;
    const tryChange = (change: Change, key: string) => {
        put(scenarioId, change);
        setSaved(null);
        close(`edit-${key}`);
    };

    const dropChange = (line: ChangeLine, name: string) => {
        const at = lines.findIndex((l) => l.key === line.key);
        const next = lines[at + 1] ?? lines[at - 1];
        drop(scenarioId, line.key);
        close(next ? `edit-${next.key}` : "trigger");
        toast(`Cambio en «${name}» quitado`, {
            duration: ACTION_TOAST_MS,
            action: { label: "Deshacer", onClick: () => put(scenarioId, line.change) },
        });
    };

    const discard = () => {
        const before = draft ?? [];
        clear(scenarioId);
        close();
        toast("Cambios descartados", { duration: ACTION_TOAST_MS, action: { label: "Deshacer", onClick: () => restore(scenarioId, before) } });
    };

    const saveAsScenario = (e: React.FormEvent) => {
        e.preventDefault();
        const name = saveName.trim();
        if (!name) return;
        const { duplicateScenario, renameScenario } = useScenarioStore.getState();
        const { addItem } = useCashflowStore.getState();
        const newId = duplicateScenario(scenarioId);
        if (!newId) return;
        renameScenario(newId, name);
        for (const item of simItems) {
            const { id: _id, ...rest } = item;
            void _id;
            addItem({ ...rest, scenarioId: newId });
        }
        clear(scenarioId);
        setSaved({ id: newId, name });
        close("saved");
        toast.success(`Guardado como «${name}». Tu plan sigue igual.`, {
            duration: ACTION_TOAST_MS,
            action: { label: "Abrir", onClick: () => navigate(`/escenario/${newId}/planificacion`) },
        });
    };

    // No confirmation step: the plan before applying is kept, and the toast undoes it.
    const applyToPlan = () => {
        const store = useCashflowStore.getState();
        const before: CashflowItem[] = store.items[scenarioId] ?? [];
        const tried = draft ?? [];
        for (const { change } of lines) {
            if (change.kind === "remove") store.removeItem(change.itemId, scenarioId);
            else if (change.kind === "add") store.addItem({ ...change.item, scenarioId });
            else {
                store.updateItem(change.itemId, scenarioId, {
                    ...(change.amount !== undefined && { amount: change.amount }),
                    ...(change.startDate !== undefined && { startDate: change.startDate }),
                    ...(change.endDate !== undefined && { endDate: change.endDate ?? undefined }),
                });
            }
        }
        clear(scenarioId);
        setSaved(null);
        close();
        toast.success(`Aplicado a «${scenarioName}»: llegas a ${destinationLabel} con ${money(model.simAtDestination, currencySymbol, 0)}.`, {
            duration: ACTION_TOAST_MS,
            action: {
                label: "Deshacer",
                onClick: () => {
                    useCashflowStore.setState((s) => ({ items: { ...s.items, [scenarioId]: before } }));
                    restore(scenarioId, tried);
                },
            },
        });
    };

    // Arrow keys move through the picker's choices.
    const pickKeys = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Escape") return close();
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        const keys = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-pick]")];
        const at = keys.indexOf(document.activeElement as HTMLButtonElement);
        if (at < 0) return;
        e.preventDefault();
        keys[(at + (e.key === "ArrowDown" ? 1 : -1) + keys.length) % keys.length].focus();
    };

    const editingKey = mode.kind === "item" ? mode.itemId : mode.kind === "added" ? mode.id : undefined;
    const editing = mode.kind === "item" ? items.find((i) => i.id === mode.itemId) : undefined;
    const editingIsLine = !!editingKey && lines.some((l) => l.key === editingKey);
    const byAmount = (a: CashflowItem, b: CashflowItem) => b.amount - a.amount;
    const groups = [
        { title: "Ingresos", list: items.filter((i) => i.type === "income").sort(byAmount) },
        { title: "Gastos", list: items.filter((i) => i.type === "expense").sort(byAmount) },
    ].filter((g) => g.list.length > 0);

    const editorFor = (key: string) => {
        if (mode.kind === "item" && editing && key === editing.id) {
            return (
                <ChangeEditor
                    key={editing.id}
                    item={editing}
                    current={changeFor(editing.id)}
                    currencySymbol={currencySymbol}
                    onTry={(change) => tryChange(change, editing.id)}
                    onClear={() => { drop(scenarioId, editing.id); close(); }}
                    onCancel={() => close(`edit-${editing.id}`)}
                />
            );
        }
        const added = mode.kind === "added" ? changeFor(mode.id) : undefined;
        if (added?.kind === "add" && key === added.id) {
            return (
                <ItemEditor
                    mode="edit"
                    initial={{ ...added.item, id: added.id, scenarioId }}
                    categories={categories}
                    currencySymbol={currencySymbol}
                    submitLabel="Probar"
                    deleteLabel="Quitar"
                    onSubmit={(item) => tryChange({ kind: "add", id: added.id, item }, added.id)}
                    onDelete={() => {
                        const line = lines.find((l) => l.key === added.id);
                        if (line) dropChange(line, added.item.name);
                    }}
                    onCancel={() => close(`edit-${added.id}`)}
                />
            );
        }
        return null;
    };

    return (
        <section ref={panelRef} aria-labelledby="changes-title" className="flex flex-col gap-4 rounded-md bg-hall-50 px-5 py-5 md:px-6">
            <h2 id="changes-title" className="font-display text-2xl font-bold uppercase tracking-[0.04em]">Tus cambios</h2>

            {lines.length === 0 && mode.kind === "idle" && !saved && (
                <p className="max-w-[48ch] text-[15px] text-hall-700">
                    Aún no has probado nada. ¿Y si cancelas una suscripción, te suben el alquiler o acabas antes un préstamo?
                    Tu plan no cambia hasta que tú lo decidas.
                </p>
            )}

            {lines.length === 0 && saved && mode.kind === "idle" && (
                <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[15px] text-hall-700">
                    <span>Guardado como «<b className="font-semibold text-board">{saved.name}</b>». Tu plan sigue igual.</span>
                    <Link
                        to={`/escenario/${saved.id}/planificacion`}
                        data-focus="saved"
                        className="font-semibold text-board underline decoration-hall-500 underline-offset-4 hover:decoration-board"
                    >
                        Abrir «{saved.name}»
                    </Link>
                </p>
            )}

            {lines.length > 0 && (
                <div className="flex flex-col gap-1">
                    <p className={caps}>Lo que cambia cada uno en {destinationLabel}</p>
                    <ul className="flex flex-col">
                        {lines.map((line) => {
                            const { name, detail } = describeChange(line, currencySymbol);
                            if (line.key === editingKey) {
                                return <li key={line.key} className="border-b border-hall-300 py-2.5 last:border-b-0">{editorFor(line.key)}</li>;
                            }
                            const isRemove = line.change.kind === "remove";
                            return (
                                <li key={line.key} className="flex items-center gap-2 border-b border-hall-300 py-2.5 last:border-b-0 sm:gap-3">
                                    <div className="min-w-0 flex-1">
                                        <p className={cn("line-clamp-2 text-[15px] font-semibold", isRemove && "line-through decoration-hall-500")}>{name}</p>
                                        <p className="line-clamp-2 text-sm text-hall-700">{detail}</p>
                                    </div>
                                    <span className={cn("shrink-0 font-display text-[20px] font-semibold tabular-nums", effectTone(line.effect))}>
                                        {signedMoney(line.effect, currencySymbol, 0)}
                                    </span>
                                    <button
                                        type="button"
                                        data-focus={`edit-${line.key}`}
                                        onClick={() => setMode(line.change.kind === "add" ? { kind: "added", id: line.key } : { kind: "item", itemId: line.key })}
                                        aria-label={`Editar el cambio en ${name}`}
                                        className={iconKey}
                                    >
                                        <Pencil size={16} aria-hidden />
                                    </button>
                                    <button type="button" onClick={() => dropChange(line, name)} aria-label={`Quitar el cambio en ${name}`} className={iconKey}>
                                        <X size={16} aria-hidden />
                                    </button>
                                </li>
                            );
                        })}
                        {lines.length > 1 && (
                            <li className="flex items-baseline justify-between gap-3 border-t-2 border-board pt-2.5 pr-[96px] sm:pr-[76px]">
                                <span className={caps}>Todos juntos</span>
                                <span className={cn("font-display text-[20px] font-bold tabular-nums", effectTone(difference))}>
                                    {signedMoney(difference, currencySymbol, 0)}
                                </span>
                            </li>
                        )}
                    </ul>
                </div>
            )}

            {/* ── Trying something ── */}
            {mode.kind === "idle" && (
                <button type="button" data-focus="trigger" onClick={() => setMode({ kind: "pick" })} className={cn(primary, "self-start")}>
                    <Plus size={16} aria-hidden />
                    Probar un cambio
                </button>
            )}

            {mode.kind === "pick" && (
                <div className="flex flex-col gap-3" onKeyDown={pickKeys}>
                    <p className={caps}>¿Qué quieres cambiar?</p>
                    <button type="button" data-pick autoFocus onClick={() => setMode({ kind: "new" })} className={cn(outline, "self-start")}>
                        <Plus size={16} aria-hidden />
                        Una partida nueva
                    </button>
                    {groups.map((group) => (
                        <div key={group.title} className="flex flex-col gap-1">
                            <p className={caps}>{group.title}</p>
                            <ul className={cn("flex flex-col rounded-[3px] border border-hall-300", items.length > 12 && "max-h-[480px] overflow-y-auto")}>
                                {group.list.map((item) => {
                                    const tried = lines.some((l) => l.key === item.id);
                                    return (
                                        <li key={item.id} className="border-b border-hall-300 last:border-b-0">
                                            <button
                                                type="button"
                                                data-pick
                                                onClick={() => setMode({ kind: "item", itemId: item.id })}
                                                className="flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left hover:bg-hall-100 cursor-pointer"
                                            >
                                                <span aria-hidden className={cn("h-3.5 w-3.5 shrink-0 rounded-[2px]", categoryColorClass(item.categoryId, categories))} />
                                                <span className="flex min-w-0 flex-1 flex-col">
                                                    <span className="truncate text-[15px] font-semibold">{item.name}</span>
                                                    <span className="text-[13px] text-hall-700">
                                                        {FREQUENCY_LABELS[item.frequency]}
                                                        {tried && " · ya probado"}
                                                    </span>
                                                </span>
                                                <span className="shrink-0 text-right font-display text-[18px] font-semibold tabular-nums">
                                                    {signedMoney(item.type === "expense" ? -item.amount : item.amount, currencySymbol, 0)}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                    <button type="button" onClick={() => close()} className={cn(quiet, "self-start")}>Cancelar</button>
                </div>
            )}

            {/* An item picked from the plan that has no change yet: its editor opens here. */}
            {editing && !editingIsLine && editorFor(editing.id)}

            {mode.kind === "new" && (
                <div className="rounded-[4px] bg-hall-100 p-3">
                    <ItemEditor
                        mode="add"
                        autoFocusName
                        categories={categories}
                        currencySymbol={currencySymbol}
                        defaultType="expense"
                        submitLabel="Probar"
                        takenNames={items.map((i) => i.name)}
                        onSubmit={(item) => {
                            const id = crypto.randomUUID();
                            tryChange({ kind: "add", id, item }, id);
                        }}
                        onCancel={() => close()}
                    />
                </div>
            )}

            {/* ── What to do with the result ── */}
            {lines.length > 0 && mode.kind === "idle" && (
                <div className="flex flex-col gap-3 border-t border-hall-300 pt-4">
                    {/* On a phone the chart is far below: say the verdict before the buttons. */}
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-hall-700 lg:hidden">
                        Tu punto más bajo: <b className="font-semibold text-board">{money(lowest.sim.balance, currencySymbol, 0)}</b>
                        <StatusPlate status={lowest.sim.status} className="px-2 py-0.5 text-xs" />
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => { setSaveName(suggestName(scenarioName, lines, currencySymbol)); setMode({ kind: "save" }); }}
                            className={outline}
                        >
                            Guardar como escenario
                        </button>
                        <button type="button" onClick={applyToPlan} className={outline}>
                            Aplicar a mi plan
                        </button>
                        <button type="button" onClick={discard} className={quiet}>Descartar</button>
                    </div>
                </div>
            )}

            {mode.kind === "save" && (
                <form
                    onSubmit={saveAsScenario}
                    onKeyDown={(e) => e.key === "Escape" && close()}
                    className="flex flex-col gap-2 border-t border-hall-300 pt-4"
                >
                    <label className="flex flex-col gap-1">
                        <span className={caps}>Nombre del escenario nuevo</span>
                        <input
                            autoFocus
                            value={saveName}
                            onChange={(e) => setSaveName(e.target.value)}
                            onFocus={(e) => e.currentTarget.select()}
                            maxLength={60}
                            className="h-11 rounded-[3px] border border-hall-300 bg-hall-50 px-3 text-[15px] focus:border-board focus:shadow-[0_0_0_1px_var(--color-board)] focus:outline-none sm:h-10"
                        />
                    </label>
                    <p className="text-sm text-hall-700">
                        {scenarios.some((sc) => sc.name === saveName.trim())
                            ? "Ya tienes un escenario con ese nombre: tendrás dos iguales."
                            : `Tu plan «${scenarioName}» se queda como está.`}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <button type="submit" className={primary}>Guardar</button>
                        <button type="button" onClick={() => close()} className={quiet}>Cancelar</button>
                    </div>
                </form>
            )}
        </section>
    );
};
