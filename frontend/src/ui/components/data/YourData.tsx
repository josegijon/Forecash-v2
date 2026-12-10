import { Download, Upload } from "lucide-react";
import { toast } from "sonner";

import { useCashflowStore, useCategoryStore, useScenarioStore } from "@/store";
import { applySnapshot, exportToCsv, ImportError, importFromJson } from "@/services";
import { useFileInput } from "@/ui/hooks/useFileInput";
import { cn } from "@/ui/utils/cn";
import { ago, dayLabel, useBackupStatus, useDownloadBackup } from "./backupStatus";

const label = "font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-hall-700";

/**
 * Datos' lead: the data lives only in this browser, what there is, how old
 * the last backup is, and the backup itself.
 */
export const YourData = () => {
    const { scenarioCount, itemCount, categoryCount, lastBackupAt, backupAge, stale } = useBackupStatus();
    const download = useDownloadBackup();

    const restore = useFileInput(".json", async (file: File) => {
        try {
            applySnapshot(await importFromJson(file));
            toast.success("Copia restaurada", { description: "Sus escenarios se han añadido a los que ya tenías." });
        } catch (err) {
            if (err instanceof ImportError && err.details) console.warn("[restore] Copia no válida:", err.details);
            const wrongFile = !(err instanceof ImportError) || ["INVALID_FILE_TYPE", "NOT_VALID_JSON", "SCHEMA_VALIDATION_FAILED"].includes(err.kind);
            toast.error(err instanceof ImportError ? err.message : "No se pudo leer el archivo", {
                description: wrongFile ? "Elige el .json que bajaste con «Descargar copia»." : undefined,
            });
        }
    });

    const csv = () => {
        try {
            exportToCsv(useScenarioStore.getState().scenarios, useCashflowStore.getState().items, useCategoryStore.getState().categories);
        } catch {
            toast.error("No se pudo exportar a hoja de cálculo");
        }
    };

    const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

    return (
        <section aria-labelledby="your-data-title" className="rounded-md bg-hall-50 px-5 py-5 md:px-7 md:py-6">
            <h2 id="your-data-title" className="font-display text-[28px] font-bold uppercase leading-tight tracking-[0.04em]">
                Tus datos están solo en este navegador
            </h2>
            <p className="mt-1 max-w-[62ch] text-[15px] text-hall-700">
                Nadie más los ve, pero si borras los datos del navegador o cambias de ordenador, se pierden.
                Una copia es un archivo que puedes guardar y restaurar cuando quieras.
            </p>

            <dl className="mt-5 flex flex-wrap gap-x-12 gap-y-4">
                <div className="flex flex-col gap-1">
                    <dt className={label}>Guardado aquí</dt>
                    <dd className="font-display text-[22px] font-semibold leading-tight">
                        {plural(scenarioCount, "escenario", "escenarios")} · {plural(itemCount, "partida", "partidas")} · {plural(categoryCount, "categoría", "categorías")}
                    </dd>
                </div>
                <div className="flex flex-col gap-1">
                    <dt className={label}>Tu última copia</dt>
                    <dd className={cn("flex items-center gap-2 font-display text-[22px] font-semibold leading-tight", stale && "text-board")}>
                        {stale && <span aria-hidden className="h-3 w-3 rounded-[2px] bg-signal" />}
                        {lastBackupAt && backupAge !== null ? (
                            <>
                                {ago(backupAge)}
                                <span className="font-sans text-sm font-normal text-hall-700">({dayLabel(lastBackupAt)})</span>
                            </>
                        ) : (
                            "Nunca has hecho una copia"
                        )}
                    </dd>
                </div>
            </dl>

            <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={download}
                    className="inline-flex h-11 items-center gap-2 rounded-[3px] bg-board px-5 font-display text-[16px] font-semibold uppercase tracking-[0.08em] text-board-glyph hover:bg-board-line cursor-pointer"
                >
                    <Download size={17} aria-hidden />
                    Descargar copia
                </button>
                <button
                    type="button"
                    onClick={restore}
                    className="inline-flex h-11 items-center gap-2 rounded-[3px] border border-hall-500 px-4 text-[15px] font-semibold text-board hover:border-board hover:bg-hall-100 cursor-pointer"
                >
                    <Upload size={17} aria-hidden />
                    Restaurar una copia
                </button>
                <span className="text-sm text-hall-700">Añade los escenarios del archivo; no borra nada.</span>
            </div>

            <button
                type="button"
                onClick={csv}
                className="mt-4 text-sm font-semibold text-hall-700 underline decoration-hall-500 underline-offset-4 hover:text-board hover:decoration-board cursor-pointer"
            >
                Exportar a hoja de cálculo (CSV)
            </button>
        </section>
    );
};
