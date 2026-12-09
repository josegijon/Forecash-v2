import { useNavigate } from "react-router";
import { toast } from "sonner";

import {
    useCategoryStore,
    useExpenseCategories,
    useIncomeCategories,
    useSettingsStore,
    useScenarioStore,
    useCashflowStore,
} from "@/store";
import type { Currency } from "@/store";

import { CategoryManagerCard } from "@/ui/components/settingsPage/CategoryManagerCard";
import { CurrencySelector } from "@/ui/components/settingsPage/CurrencySelector";
import { ImportExportCard } from "@/ui/components/settingsPage/ImportExportCard";
import { ScenarioManagerCard } from "@/ui/components/settingsPage/ScenarioManagerCard";
import { DangerZoneCard } from "@/ui/components/settingsPage/DangerZoneCard";
import {
    applySnapshot,
    buildSnapshot,
    exportToCsv,
    exportToJson,
    ImportError,
    importFromJson,
} from "@/services";
import { useFileInput } from "@/ui/hooks/useFileInput";

// ── DataPage ──────────────────────────────────────────────────────────────────

export const DataPage = () => {
    const { addCategory, removeCategory, renameCategory, resetCategories } = useCategoryStore();
    const expenseCategories = useExpenseCategories();
    const incomeCategories = useIncomeCategories();

    const { currency, setCurrency } = useSettingsStore();
    const navigate = useNavigate();

    const { scenarios, addScenario, renameScenario, removeScenario, setActiveScenario } =
        useScenarioStore();
    const { items } = useCashflowStore();

    const handleDeleteScenario = (id: string) => {
        const newActiveId = removeScenario(id);
        if (newActiveId) {
            setActiveScenario(newActiveId);
            navigate(`/escenario/${newActiveId}/planificacion`);
        }
    };

    const handleExportJson = () => {
        try {
            exportToJson(buildSnapshot());
            toast.success("Exportación completada", { description: "El archivo JSON se ha descargado." });
        } catch {
            toast.error("Error al exportar", { description: "No se pudo generar el archivo JSON." });
        }
    };

    const handleExportCsv = () => {
        try {
            exportToCsv(scenarios, items, useCategoryStore.getState().categories);
            toast.success("Exportación completada", { description: "El archivo CSV se ha descargado." });
        } catch {
            toast.error("Error al exportar", { description: "No se pudo generar el archivo CSV." });
        }
    };

    const handleImportFile = async (file: File) => {
        try {
            applySnapshot(await importFromJson(file));
            toast.success("Importación completada", {
                description: "Los escenarios se han añadido sin borrar los existentes.",
            });
        } catch (err) {
            if (err instanceof ImportError) {
                toast.error(err.message, {
                    description: err.details ?? "Comprueba que el archivo es un JSON exportado desde Forecash.",
                });
            } else {
                toast.error("Error inesperado al importar", { description: "El archivo puede estar corrupto." });
            }
        }
    };

    const handleImport = useFileInput(".json", handleImportFile);

    const handleClearAllData = () => {
        const cashflowStore = useCashflowStore.getState();
        const scenarioStore = useScenarioStore.getState();
        scenarioStore.scenarios.forEach((s) => cashflowStore.removeAllByScenario(s.id));
        scenarioStore.removeAllScenarios();
        resetCategories();
        localStorage.clear();
        navigate("/");
    };

    const hasData = scenarios.length > 0 || Object.values(items).some((arr) => arr.length > 0);

    return (
        <div className="flex-1 overflow-y-auto scrollbar-hide">
            <div className="max-w-5xl mx-auto space-y-10 pb-10">

                {/* ── Categorías ── */}
                <PageSection
                    label="Categorías"
                    description="Organiza tus ingresos y gastos"
                >
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <CategoryManagerCard
                            type="expense"
                            categories={expenseCategories}
                            onAdd={(name) => addCategory(name, "expense")}
                            onRename={renameCategory}
                            onDelete={removeCategory}
                        />
                        <CategoryManagerCard
                            type="income"
                            categories={incomeCategories}
                            onAdd={(name) => addCategory(name, "income")}
                            onRename={renameCategory}
                            onDelete={removeCategory}
                        />
                    </div>
                </PageSection>

                {/* ── Preferencias ── */}
                <PageSection
                    label="Preferencias"
                    description="Configuración general de la aplicación"
                >
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.6fr] gap-4">
                        <CurrencySelector
                            value={currency}
                            onChange={(code) => setCurrency(code as Currency)}
                        />
                        <ImportExportCard
                            onExportJson={handleExportJson}
                            onExportCsv={handleExportCsv}
                            onImport={handleImport}
                        />
                    </div>
                </PageSection>

                {/* ── Escenarios ── */}
                <PageSection
                    label="Escenarios"
                    description="Gestiona tus escenarios financieros"
                >
                    <ScenarioManagerCard
                        scenarios={scenarios}
                        onAdd={addScenario}
                        onRename={renameScenario}
                        onDelete={handleDeleteScenario}
                    />
                </PageSection>

                {/* ── Zona peligrosa ── */}
                <DangerZoneCard onClearAllData={handleClearAllData} hasData={hasData} />

            </div>
        </div>
    );
};

// ── PageSection ───────────────────────────────────────────────────────────────
const PageSection = ({
    label,
    description,
    children,
}: {
    label: string;
    description?: string;
    children: React.ReactNode;
}) => (
    <section className="space-y-4">
        <div className="flex items-baseline gap-3">
            <div>
                <h2 className="text-sm font-bold text-foreground tracking-tight">{label}</h2>
                {description && (
                    <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
                )}
            </div>
            <div className="flex-1 h-px bg-border mt-1" />
        </div>
        {children}
    </section>
);
