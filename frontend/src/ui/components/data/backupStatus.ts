import { useMemo } from "react";
import { toast } from "sonner";

import { parseISODate } from "@core";

import { buildSnapshot, exportToJson } from "@/services";
import { useCashflowStore, useCategoryStore, useScenarioStore, useSettingsStore } from "@/store";
import { MONTH_NAMES } from "@/ui/components/board/status";

/** After this many days without a backup, the data block and the rail nudge. */
export const BACKUP_STALE_DAYS = 30;

const DAY = 24 * 60 * 60 * 1000;

const daysSince = (iso: string) => {
    const { year, month, day } = parseISODate(iso);
    const then = new Date(year, month, day).getTime();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return Math.round((today - then) / DAY);
};

/** "hoy", "ayer", "hace 5 días", "hace 3 semanas", "hace 4 meses". */
export const ago = (days: number) => {
    if (days <= 0) return "hoy";
    if (days === 1) return "ayer";
    if (days < 14) return `hace ${days} días`;
    if (days < 60) return `hace ${Math.round(days / 7)} semanas`;
    return `hace ${Math.round(days / 30)} meses`;
};

/** "2 de noviembre" (with the year when it is not this one). */
export const dayLabel = (iso: string) => {
    const { year, month, day } = parseISODate(iso);
    return `${day} de ${MONTH_NAMES[month]}${year !== new Date().getFullYear() ? ` de ${year}` : ""}`;
};

/**
 * What is stored in this browser and how old the last backup is. Nudges
 * only when there is something to lose: items exist, and either the last
 * copy is a month old or there was never one and the data is not from today.
 */
export const useBackupStatus = () => {
    const scenarios = useScenarioStore((s) => s.scenarios);
    const items = useCashflowStore((s) => s.items);
    const categories = useCategoryStore((s) => s.categories);
    const lastBackupAt = useSettingsStore((s) => s.lastBackupAt);

    return useMemo(() => {
        const ids = new Set(scenarios.map((s) => s.id));
        const itemCount = Object.entries(items).reduce((n, [id, list]) => n + (ids.has(id) ? list.length : 0), 0);
        const backupAge = lastBackupAt ? daysSince(lastBackupAt) : null;

        const firstDates = scenarios.map((s) => s.balanceDate).filter((d): d is NonNullable<typeof d> => !!d);
        const dataAge = firstDates.length ? Math.max(...firstDates.map(daysSince)) : 0;

        const stale = backupAge === null ? itemCount > 0 : backupAge >= BACKUP_STALE_DAYS;
        const nudge = itemCount > 0 && (backupAge === null ? dataAge >= 1 : backupAge >= BACKUP_STALE_DAYS);

        return {
            scenarioCount: scenarios.length,
            itemCount,
            categoryCount: categories.length,
            lastBackupAt,
            backupAge,
            stale,
            nudge,
        };
    }, [scenarios, items, categories, lastBackupAt]);
};

/** Downloads the JSON backup and stamps the date. Shared with Borrar todo. */
export const useDownloadBackup = () => {
    const markBackup = useSettingsStore((s) => s.markBackup);
    return () => {
        try {
            exportToJson(buildSnapshot());
            markBackup();
            toast.success("Copia descargada", { description: "Guárdala en un sitio seguro: tu carpeta de documentos o tu nube." });
        } catch {
            toast.error("No se pudo crear la copia");
        }
    };
};

