import { addMonths, toISODateString, toISOFirstOfMonth, type CashflowItem } from "@core";

import { useCashflowStore, useCategoryStore, useScenarioStore } from "@/store";

export const SAMPLE_NAME = "Ejemplo";

/** The example's starting point: today's balance, cushion and capital goal. */
export const SAMPLE_SETTINGS = { initialBalance: 1800, cushion: 1500, capitalGoal: 10000 } as const;

type SampleItem = Omit<CashflowItem, "id" | "scenarioId">;

/**
 * A typical situation, dated from the current month: a salary with two
 * bonuses a year, rent, food, bills, a car loan that ends, a yearly car
 * insurance and a deposit for a new flat that dips below the cushion.
 * `categoryFor` picks the category id for a default id, with a fallback.
 */
export const sampleItems = (
    referenceYear: number,
    referenceMonth: number,
    categoryFor: (defaultId: string, type: CashflowItem["type"]) => string,
): SampleItem[] => {
    const at = (offset: number) => toISODateString(toISOFirstOfMonth(addMonths({ year: referenceYear, month: referenceMonth }, offset)));
    // The next June or December, for the twice-yearly bonus.
    const toBonus = [...Array(6).keys()].find((k) => (referenceMonth + k + 1) % 6 === 5)! + 1;

    const item = (type: CashflowItem["type"], name: string, amount: number, cat: string, rest: Partial<SampleItem>): SampleItem => ({
        type,
        name,
        amount,
        categoryId: categoryFor(cat, type),
        frequency: "monthly",
        startDate: at(0),
        ...rest,
    });

    return [
        item("income", "Nómina", 1850, "cat-1", {}),
        item("income", "Paga extra", 1850, "cat-1", { frequency: "semiannual", startDate: at(toBonus) }),
        item("expense", "Alquiler", 850, "cat-3", {}),
        item("expense", "Comida", 320, "cat-4", {}),
        item("expense", "Luz e internet", 95, "cat-8", {}),
        item("expense", "Préstamo coche", 180, "cat-6", { endDate: at(11) }),
        item("expense", "Seguro coche", 480, "cat-9", { frequency: "annual", startDate: at(2) }),
        item("expense", "Fianza piso nuevo", 2400, "cat-3", { frequency: "once", startDate: at(3) }),
    ];
};

/**
 * Opens the example: reuses a scenario named "Ejemplo" if there is one,
 * otherwise creates it with the sample items. Returns its id.
 */
export const openSampleScenario = (): string => {
    const scenarios = useScenarioStore.getState();
    const existing = scenarios.scenarios.find((s) => s.name === SAMPLE_NAME);
    if (existing) return existing.id;

    const { categories } = useCategoryStore.getState();
    const categoryFor = (defaultId: string, type: CashflowItem["type"]) =>
        categories.find((c) => c.id === defaultId && c.type === type)?.id ??
        categories.find((c) => c.type === type)?.id ??
        defaultId;

    const id = scenarios.addScenario(SAMPLE_NAME);
    scenarios.setInitialBalance(id, SAMPLE_SETTINGS.initialBalance);
    scenarios.setCushionBalance(id, SAMPLE_SETTINGS.cushion);
    scenarios.setCapitalGoal(id, SAMPLE_SETTINGS.capitalGoal);

    const now = new Date();
    const { addItem } = useCashflowStore.getState();
    for (const item of sampleItems(now.getFullYear(), now.getMonth(), categoryFor)) addItem({ ...item, scenarioId: id });
    return id;
};

/**
 * Leaves the example for the person's own plan: the first other scenario,
 * or a new empty one if the example is all there is. With `remove`, the
 * example and its items are deleted. Returns the scenario to go to.
 */
export const leaveSampleScenario = (sampleId: string, remove: boolean): string => {
    const scenarios = useScenarioStore.getState();
    const target = scenarios.scenarios.find((s) => s.id !== sampleId)?.id ?? scenarios.addScenario("Escenario principal");
    scenarios.setActiveScenario(target);
    if (remove) {
        useCashflowStore.getState().removeAllByScenario(sampleId);
        useScenarioStore.getState().removeScenario(sampleId);
    }
    return target;
};
