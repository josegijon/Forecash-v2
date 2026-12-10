import { useState } from "react";
import { useNavigate } from "react-router";

import { useCashflowStore, useCategoryStore, useScenarioStore } from "@/store";
import { useBackupStatus, useDownloadBackup } from "./backupStatus";

/**
 * The last band: wipes everything stored in this browser. Confirms in
 * place, says exactly what goes, and offers a backup first.
 */
export const EraseAll = () => {
    const [confirming, setConfirming] = useState(false);
    const { scenarioCount, itemCount } = useBackupStatus();
    const download = useDownloadBackup();
    const navigate = useNavigate();
    const empty = scenarioCount === 0 && itemCount === 0;

    const erase = () => {
        const cashflow = useCashflowStore.getState();
        const scenarios = useScenarioStore.getState();
        scenarios.scenarios.forEach((s) => cashflow.removeAllByScenario(s.id));
        scenarios.removeAllScenarios();
        useCategoryStore.getState().resetCategories();
        localStorage.clear();
        navigate("/");
    };

    return (
        <section aria-labelledby="erase-title" className="rounded-md border-2 border-destructive/60 px-5 py-4 md:px-7">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <div>
                    <h2 id="erase-title" className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-destructive">Borrar todo</h2>
                    <p className="text-sm text-hall-700">Escenarios, partidas, categorías y preferencias de este navegador.</p>
                </div>
                {!confirming && (
                    <button
                        type="button"
                        disabled={empty}
                        onClick={() => setConfirming(true)}
                        className="h-10 rounded-[3px] border border-destructive px-4 text-sm font-semibold text-destructive hover:bg-destructive hover:text-white disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
                    >
                        Borrar todo…
                    </button>
                )}
            </div>

            {confirming && (
                <div role="alertdialog" aria-labelledby="erase-confirm" className="mt-4 flex flex-col gap-3 border-t border-destructive/30 pt-4">
                    <p id="erase-confirm" className="font-semibold">
                        Se borrarán {scenarioCount} {scenarioCount === 1 ? "escenario" : "escenarios"} y {itemCount} {itemCount === 1 ? "partida" : "partidas"}. No se puede deshacer.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={download}
                            className="h-10 rounded-[3px] border border-hall-500 px-4 text-sm font-semibold text-board hover:border-board hover:bg-hall-100 cursor-pointer"
                        >
                            Descargar copia antes
                        </button>
                        <button
                            type="button"
                            onClick={erase}
                            className="h-10 rounded-[3px] bg-destructive px-4 font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-white hover:opacity-90 cursor-pointer"
                        >
                            Borrar todo
                        </button>
                        <button
                            type="button"
                            autoFocus
                            onClick={() => setConfirming(false)}
                            className="h-10 rounded-[3px] px-3 text-sm font-semibold text-hall-700 hover:bg-hall-100 hover:text-board cursor-pointer"
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
};
