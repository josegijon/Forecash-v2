import { z } from "zod";
import { CurrencySchema, FinancialAmountSchema, FrequencySchema, IdSchema, ISODateStringSchema, ItemTypeSchema, NameSchema, withDecimalPrecision } from "./primitives";

/* ── Constantes de límites ──────────────────────────────────────────────── */

const MAX_SCENARIOS = 50;
const MAX_ITEMS_PER_SCENARIO = 1_000;
const MAX_CATEGORIES = 200;
const MAX_FINANCIAL_AMOUNT = 999_999_999;

/* ── Primitivos de dominio ──────────────────────────────────────────────── */

export const ExportedAtSchema = z.iso.datetime({
    error: "exportedAt debe ser una fecha/hora ISO 8601 válida (UTC)",
}).max(40, "exportedAt excede la longitud máxima permitida.");

/* ── Entidades ──────────────────────────────────────────────────────────── */

export const CategorySchema = z
    .object({
        id: IdSchema,
        name: NameSchema,
        type: ItemTypeSchema,
    })
    .strict();

export const ScenarioSchema = z.object({
    id: IdSchema,
    name: NameSchema,
    initialBalance: withDecimalPrecision(
        z.number().min(Number.MIN_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER)
    ),
    balanceDate: ISODateStringSchema.optional(),
    savingsGoal: withDecimalPrecision(z.number().min(0).max(MAX_FINANCIAL_AMOUNT)),
    cushionBalance: withDecimalPrecision(z.number().min(0).max(MAX_FINANCIAL_AMOUNT)),
    capitalGoal: withDecimalPrecision(z.number().min(0).max(MAX_FINANCIAL_AMOUNT)).optional(),
});

export const CashflowItemSchema = z
    .object({
        id: IdSchema,
        scenarioId: IdSchema,
        type: ItemTypeSchema,
        name: NameSchema,
        amount: FinancialAmountSchema.max(MAX_FINANCIAL_AMOUNT),
        categoryId: IdSchema,
        frequency: FrequencySchema,
        startDate: ISODateStringSchema,
        endDate: ISODateStringSchema.optional(),
    })
    .refine(
        (item) => !(item.frequency === "once" && item.endDate !== undefined),
        {
            message: "Un ítem con frecuencia 'once' no puede tener endDate",
            path: ["endDate"],
        },
    )
    .refine(
        (item) => item.endDate === undefined || item.endDate >= item.startDate,
        {
            message: "endDate debe ser posterior o igual a startDate",
            path: ["endDate"],
        },
    );

/* ── Snapshot ───────────────────────────────────────────────────────────── */

export const AppSnapshotV1Schema = z
    .object({
        version: z.literal(1),
        exportedAt: ExportedAtSchema,
        scenarios: z.array(ScenarioSchema).min(1).max(MAX_SCENARIOS),
        items: z.record(
            z.string(),
            z.array(CashflowItemSchema).max(MAX_ITEMS_PER_SCENARIO),
        ),
        categories: z.array(CategorySchema).max(MAX_CATEGORIES),
        currency: CurrencySchema.optional(),
    })
    .superRefine((snap, ctx) => {
        if (Object.keys(snap.items).length > MAX_SCENARIOS) {
            ctx.addIssue({
                code: "custom",
                path: ["items"],
                message: `items no puede tener más de ${MAX_SCENARIOS} claves`,
            });
            return;
        }

        const scenarioIds = new Set(snap.scenarios.map((s) => s.id));
        const categoryIds = new Set(snap.categories.map((c) => c.id));

        if (scenarioIds.size !== snap.scenarios.length) {
            ctx.addIssue({
                code: "custom",
                path: ["scenarios"],
                message: "Los IDs de scenarios deben ser únicos",
            });
            return;
        }

        if (categoryIds.size !== snap.categories.length) {
            ctx.addIssue({
                code: "custom",
                path: ["categories"],
                message: "Los IDs de categories deben ser únicos",
            });
            return;
        }

        // Cada clave de items debe corresponder a un escenario existente
        for (const key of Object.keys(snap.items)) {
            if (!scenarioIds.has(key)) {
                ctx.addIssue({
                    code: "custom",
                    path: ["items", key],
                    message: `La clave de items "${key}" no corresponde a ningún escenario`,
                });
            }
        }

        // Cada item debe referenciar su escenario y una categoría existente
        for (const [scenarioId, items] of Object.entries(snap.items)) {
            for (let i = 0; i < items.length; i++) {
                const item = items[i];

                if (item.scenarioId !== scenarioId) {
                    ctx.addIssue({
                        code: "custom",
                        path: ["items", scenarioId, i, "scenarioId"],
                        message: `scenarioId "${item.scenarioId}" no coincide con la clave "${scenarioId}"`,
                    });
                }

                if (!categoryIds.has(item.categoryId)) {
                    ctx.addIssue({
                        code: "custom",
                        path: ["items", scenarioId, i, "categoryId"],
                        message: `categoryId "${item.categoryId}" no existe en categories`,
                    });
                }
            }
        }
    });

/* ── Tipos inferidos ────────────────────────────────────────────────────── */

export type ValidatedSnapshot = z.infer<typeof AppSnapshotV1Schema>;
export type ValidatedCashflowItem = z.infer<typeof CashflowItemSchema>;
export type ValidatedScenario = z.infer<typeof ScenarioSchema>;
