import { prepareSnapshotImport } from "@core";

import { useCashflowStore, useCategoryStore, useScenarioStore, useSettingsStore } from "@/store";
import type { Category, Currency } from "@/store";
import type { ValidatedSnapshot } from "@/schemas/snapshot.schema";

/**
 * Construye el snapshot exportable con el estado actual de los stores.
 * Solo incluye ítems de escenarios que existen y añade como «Sin categoría»
 * las categorías que los ítems referencian pero ya no existen, para que el
 * archivo siempre pase la validación al volver a importarlo.
 */
export const buildSnapshot = (): ValidatedSnapshot => {
    const { scenarios } = useScenarioStore.getState();
    const { items } = useCashflowStore.getState();
    const { categories } = useCategoryStore.getState();
    const { currency } = useSettingsStore.getState();

    const scenarioIds = new Set(scenarios.map((s) => s.id));
    const scenarioItems = Object.fromEntries(
        Object.entries(items).filter(([scenarioId]) => scenarioIds.has(scenarioId)),
    );

    const knownCategoryIds = new Set(categories.map((c) => c.id));
    const orphanedCategories = new Map<string, Category>();
    for (const list of Object.values(scenarioItems)) {
        for (const item of list) {
            if (!knownCategoryIds.has(item.categoryId) && !orphanedCategories.has(item.categoryId)) {
                orphanedCategories.set(item.categoryId, {
                    id: item.categoryId,
                    name: "Sin categoría",
                    type: item.type,
                });
            }
        }
    }

    return {
        version: 1,
        exportedAt: new Date().toISOString(),
        scenarios,
        items: scenarioItems,
        categories: [...categories, ...orphanedCategories.values()],
        currency,
    } satisfies ValidatedSnapshot;
};

/**
 * Añade el contenido de un snapshot validado a los stores sin borrar nada:
 * cada escenario importado se crea como uno nuevo, con IDs nuevos.
 */
export const applySnapshot = (snapshot: ValidatedSnapshot) => {
    const scenarioStore = useScenarioStore.getState();
    const cashflowStore = useCashflowStore.getState();
    const categoryStore = useCategoryStore.getState();
    const settingsStore = useSettingsStore.getState();

    const { scenariosToImport, categoriesToAdd, currency } = prepareSnapshotImport(
        snapshot,
        categoryStore.categories,
    );

    scenariosToImport.forEach(({ scenario, items }) => {
        const newId = scenarioStore.addScenario(scenario.name);
        scenarioStore.setInitialBalance(newId, scenario.initialBalance, scenario.balanceDate ?? null);
        scenarioStore.setSavingsGoal(newId, scenario.savingsGoal);
        scenarioStore.setCushionBalance(newId, scenario.cushionBalance);
        if (scenario.capitalGoal !== undefined) {
            scenarioStore.setCapitalGoal(newId, scenario.capitalGoal);
        }
        items.forEach((item) => cashflowStore.addItem({ ...item, scenarioId: newId }));
    });

    categoriesToAdd.forEach((c) => categoryStore.addCategory(c.name, c.type));

    if (currency) {
        settingsStore.setCurrency(currency as Currency);
    }
};
