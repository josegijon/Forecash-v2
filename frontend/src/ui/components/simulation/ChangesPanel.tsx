import { useState } from "react";
import { useNavigate } from "react-router";
import { Pencil, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { ACTION_TOAST_MS } from "@/ui/components/feedback/toastTiming";

import { useCashflowStore, useScenarioStore } from "@/store";
import { categoryColorClass } from "@/ui/components/planning/categoryColors";
import { ItemEditor } from "@/ui/components/planning/ItemEditor";
import { money, signedMoney } from "@/ui/components/planning/money";
import { FREQUENCY_LABELS } from "@/ui/utils/frequencyLabels";
import { cn } from "@/ui/utils/cn";
import { ChangeEditor } from "./ChangeEditor";
import { describeChange } from "./describeChange";
import { useSimulationDraft } from "./useSimulationDraft";
import type { SimulationModel } from "./useSimulationModel";

type Mode =
    | { kind: "idle" }
    | { kind: "pick" }
    | { kind: "item"; itemId: string }
    | { kind: "new" }
    | { kind: "added"; id: string }
    | { kind: "save" }
    | { kind: "apply" };

const primary =
    "inline-flex h-10 items-center gap-2 rounded-[3px] bg-board px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer";
const quiet =
    "inline-flex h-10 items-center gap-1.5 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer";
const outline =
    "inline-flex h-10 items-center gap-1.5 rounded-[3px] border border-hall-500 px-3 text-sm font-semibold text-board hover:border-board hover:bg-hall-100 cursor-pointer";

/**
 * The test bench: what is being tried on the plan, each change with its
 * own effect at the destination, and what to do with the result.
 */
export const ChangesPanel = ({ model }: { model: SimulationModel }) => {
    const { scenarioId, scenarioName, items, categories, currencySymbol, lines, simItems, difference, destinationLabel } = model;
    const [mode, setMode] = useState<Mode>({ kind: "idle" });
    const [saveName, setSaveName] = useState("");
    const navigate = useNavigate();

    const { put, drop, clear, restore } = useSimulationDraft.getState();
    const draft = useSimulationDraft((s) => s.byScenario[scenarioId]);

    const close = () => setMode({ kind: "idle" });
    const changeFor = (key: string) => lines.find((l) => l.key === key)?.change;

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
        close();
        toast.success(`Guardado como «${name}». Tu plan sigue igual.`, {
            duration: ACTION_TOAST_MS,
            action: { label: "Abrir", onClick: () => navigate(`/escenario/${newId}/planificacion`) },
        });
    };

    const applyToPlan = () => {
        const { addItem, removeItem, updateItem } = useCashflowStore.getState();
        for (const { change } of lines) {
            if (change.kind === "remove") removeItem(change.itemId, scenarioId);
            else if (change.kind === "add") addItem({ ...change.item, scenarioId });
            else {
                updateItem(change.itemId, scenarioId, {
                    ...(change.amount !== undefined && { amount: change.amount }),
                    ...(change.startDate !== undefined && { startDate: change.startDate }),
                    ...(change.endDate !== undefined && { endDate: change.endDate ?? undefined }),
                });
            }
        }
        clear(scenarioId);
        close();
        toast.success("Cambios aplicados a tu plan");
    };

    const editing = mode.kind === "item" ? items.find((i) => i.id === mode.itemId) : undefined;
    const addedChange = mode.kind === "added" ? changeFor(mode.id) : undefined;
    const sorted = [...items].sort((a, b) => (a.type === b.type ? b.amount - a.amount : a.type === "income" ? -1 : 1));

    return (
        <section aria-labelledby="changes-title" className="flex flex-col gap-4 rounded-md bg-hall-50 px-5 py-5 md:px-6">
            <h2 id="changes-title" className="font-display text-2xl font-bold uppercase tracking-[0.04em]">Tus cambios</h2>

            {lines.length === 0 && mode.kind === "idle" && (
                <p className="max-w-[48ch] text-[15px] text-hall-700">
                    Aún no has probado nada. ¿Y si cancelas una suscripción, te suben el alquiler o acabas antes un préstamo?
                    Tu plan no cambia hasta que tú lo decidas.
                </p>
            )}

            {lines.length > 0 && (
                <ul className="flex flex-col">
                    {lines.map((line) => {
                        const { name, detail } = describeChange(line, currencySymbol);
                        const isRemove = line.change.kind === "remove";
                        return (
                            <li key={line.key} className="flex items-center gap-3 border-b border-hall-300 py-2.5 last:border-b-0">
                                <div className="min-w-0 flex-1">
                                    <p className={cn("truncate font-semibold", isRemove && "line-through decoration-hall-500")}>{name}</p>
                                    <p className="truncate text-sm text-hall-700">{detail}</p>
                                </div>
                                <span
                                    className={cn(
                                        "shrink-0 font-display text-[20px] font-semibold tabular-nums",
                                        line.effect > 0 ? "text-on-time" : line.effect < 0 ? "text-destructive" : "text-hall-700",
                                    )}
                                >
                                    {signedMoney(line.effect, currencySymbol, 0)}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setMode(line.change.kind === "add" ? { kind: "added", id: line.key } : { kind: "item", itemId: line.key })}
                                    aria-label={`Editar el cambio en ${name}`}
                                    className="grid h-8 w-8 shrink-0 place-items-center rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                                >
                                    <Pencil size={16} aria-hidden />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => drop(scenarioId, line.key)}
                                    aria-label={`Deshacer el cambio en ${name}`}
                                    className="grid h-8 w-8 shrink-0 place-items-center rounded-[3px] text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                                >
                                    <X size={16} aria-hidden />
                                </button>
                            </li>
                        );
                    })}
                    {lines.length > 1 && (
                        <li className="flex items-baseline justify-between gap-3 border-t-2 border-board pt-2.5 pr-[76px]">
                            <span className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-hall-700">
                                En {destinationLabel}
                            </span>
                            <span className={cn("font-display text-[20px] font-bold tabular-nums", difference > 0 ? "text-on-time" : difference < 0 ? "text-destructive" : "")}>
                                {signedMoney(difference, currencySymbol, 0)}
                            </span>
                        </li>
                    )}
                </ul>
            )}

            {/* ── Trying something ── */}
            {mode.kind === "idle" && (
                <button type="button" onClick={() => setMode({ kind: "pick" })} className={cn(primary, "self-start")}>
                    <Plus size={16} aria-hidden />
                    Probar un cambio
                </button>
            )}

            {mode.kind === "pick" && (
                <div className="flex flex-col gap-2">
                    <p className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-hall-700">¿Qué quieres cambiar?</p>
                    <ul className="flex max-h-[320px] flex-col overflow-y-auto rounded-[3px] border border-hall-300">
                        {sorted.map((item) => {
                            const tried = lines.some((l) => l.key === item.id);
                            return (
                                <li key={item.id} className="border-b border-hall-300 last:border-b-0">
                                    <button
                                        type="button"
                                        onClick={() => setMode({ kind: "item", itemId: item.id })}
                                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-hall-100 cursor-pointer"
                                    >
                                        <span aria-hidden className={cn("h-3.5 w-3.5 shrink-0 rounded-[2px]", categoryColorClass(item.categoryId, categories))} />
                                        <span className="min-w-0 flex-1 truncate font-semibold">
                                            {item.name}
                                            {tried && <span className="ml-2 text-xs font-semibold text-hall-700">ya probado</span>}
                                        </span>
                                        <span className="shrink-0 text-sm text-hall-700">{FREQUENCY_LABELS[item.frequency].toLowerCase()}</span>
                                        <span className="w-24 shrink-0 text-right font-display text-[17px] font-semibold tabular-nums">
                                            {signedMoney(item.type === "expense" ? -item.amount : item.amount, currencySymbol, 0)}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setMode({ kind: "new" })} className={outline}>
                            <Plus size={16} aria-hidden />
                            Una partida nueva
                        </button>
                        <button type="button" onClick={close} className={quiet}>Cancelar</button>
                    </div>
                </div>
            )}

            {editing && (
                <ChangeEditor
                    key={editing.id}
                    item={editing}
                    current={changeFor(editing.id)}
                    currencySymbol={currencySymbol}
                    onTry={(change) => { put(scenarioId, change); close(); }}
                    onClear={() => { drop(scenarioId, editing.id); close(); }}
                    onCancel={close}
                />
            )}

            {mode.kind === "new" && (
                <div className="rounded-[3px] border border-hall-300 bg-hall-100/60 p-3">
                    <ItemEditor
                        mode="add"
                        categories={categories}
                        currencySymbol={currencySymbol}
                        defaultType="expense"
                        onSubmit={(item) => { put(scenarioId, { kind: "add", id: crypto.randomUUID(), item }); close(); }}
                        onCancel={close}
                    />
                </div>
            )}

            {addedChange?.kind === "add" && (
                <div className="rounded-[3px] border border-hall-300 bg-hall-100/60 p-3">
                    <ItemEditor
                        mode="edit"
                        initial={{ ...addedChange.item, id: addedChange.id, scenarioId }}
                        categories={categories}
                        currencySymbol={currencySymbol}
                        onSubmit={(item) => { put(scenarioId, { kind: "add", id: addedChange.id, item }); close(); }}
                        onDelete={() => { drop(scenarioId, addedChange.id); close(); }}
                        onCancel={close}
                    />
                </div>
            )}

            {/* ── What to do with the result ── */}
            {lines.length > 0 && mode.kind === "idle" && (
                <div className="flex flex-wrap items-center gap-2 border-t border-hall-300 pt-4">
                    <button type="button" onClick={() => { setSaveName(`${scenarioName} con cambios`); setMode({ kind: "save" }); }} className={outline}>
                        Guardar como escenario
                    </button>
                    <button type="button" onClick={() => setMode({ kind: "apply" })} className={outline}>
                        Aplicar a mi plan
                    </button>
                    <button type="button" onClick={discard} className={quiet}>Descartar</button>
                </div>
            )}

            {mode.kind === "save" && (
                <form onSubmit={saveAsScenario} className="flex flex-col gap-2 border-t border-hall-300 pt-4">
                    <label className="flex flex-col gap-1">
                        <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-hall-700">Nombre del escenario nuevo</span>
                        <input
                            autoFocus
                            value={saveName}
                            onChange={(e) => setSaveName(e.target.value)}
                            maxLength={60}
                            className="h-10 rounded-[3px] border border-hall-300 bg-hall-50 px-3 text-[15px] focus:border-board focus:shadow-[0_0_0_1px_var(--color-board)] focus:outline-none"
                        />
                    </label>
                    <p className="text-sm text-hall-700">Tu plan «{scenarioName}» se queda como está.</p>
                    <div className="flex flex-wrap gap-2">
                        <button type="submit" className={primary}>Guardar</button>
                        <button type="button" onClick={close} className={quiet}>Cancelar</button>
                    </div>
                </form>
            )}

            {mode.kind === "apply" && (
                <div role="alertdialog" aria-labelledby="apply-title" className="flex flex-col gap-2 border-t border-hall-300 pt-4">
                    <p id="apply-title" className="font-semibold">
                        ¿Aplicar {lines.length === 1 ? "este cambio" : `estos ${lines.length} cambios`} a «{scenarioName}»?
                    </p>
                    <p className="text-sm text-hall-700">
                        Cambia tus partidas de verdad: llegarías a {destinationLabel} con {money(model.simAtDestination, currencySymbol, 0)}.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" autoFocus onClick={applyToPlan} className={primary}>Aplicar</button>
                        <button type="button" onClick={close} className={quiet}>Cancelar</button>
                    </div>
                </div>
            )}
        </section>
    );
};
