import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { CategoryPersistedSchema } from "@/schemas/store.schemas";
import { createValidatedMerge } from "./persist-validation";

export interface Category {
    id: string;
    name: string;
    type: "income" | "expense";
}

interface CategoryState {
    categories: Category[];
    addCategory: (name: string, type: "income" | "expense") => void;
    removeCategory: (id: string) => void;
    renameCategory: (id: string, newName: string) => void;
    resetCategories: () => void;
}

/**
 * Starting categories. Ids cat-1..cat-7 keep their original meaning so
 * older data and backups still match. Expenses stop at eight: one per
 * category colour (cat-1..8), so no two default categories share a colour.
 * Order is the order shown and sets each expense category's colour.
 */
const DEFAULT_CATEGORIES: Category[] = [
    { id: "cat-1", name: "Salario", type: "income" },
    { id: "cat-11", name: "Trabajos extra", type: "income" },
    { id: "cat-12", name: "Ayudas y prestaciones", type: "income" },
    { id: "cat-13", name: "Rentas e intereses", type: "income" },
    { id: "cat-2", name: "Regalos y otros", type: "income" },
    { id: "cat-3", name: "Vivienda", type: "expense" },
    { id: "cat-8", name: "Facturas y suministros", type: "expense" },
    { id: "cat-4", name: "Comida", type: "expense" },
    { id: "cat-5", name: "Transporte", type: "expense" },
    { id: "cat-6", name: "Préstamos y deudas", type: "expense" },
    { id: "cat-7", name: "Suscripciones", type: "expense" },
    { id: "cat-9", name: "Seguros y salud", type: "expense" },
    { id: "cat-10", name: "Ocio y viajes", type: "expense" },
];

export const useCategoryStore = create<CategoryState>()(
    persist(
        (set) => ({
            categories: DEFAULT_CATEGORIES,

            addCategory: (name, type) =>
                set((state) => {
                    const trimmed = name.trim();
                    if (!trimmed) return state;

                    const exists = state.categories.some(
                        (c) =>
                            c.name.toLowerCase() === trimmed.toLowerCase() &&
                            c.type === type,
                    );
                    if (exists) return state;

                    return {
                        categories: [
                            ...state.categories,
                            { id: crypto.randomUUID(), name: trimmed, type },
                        ],
                    };
                }),

            removeCategory: (id) =>
                set((state) => ({
                    categories: state.categories.filter((c) => c.id !== id),
                })),

            renameCategory: (id, newName) =>
                set((state) => {
                    const trimmed = newName.trim();
                    if (!trimmed) return state;
                    return {
                        categories: state.categories.map((c) =>
                            c.id === id ? { ...c, name: trimmed } : c,
                        ),
                    };
                }),

            resetCategories: () => set({ categories: DEFAULT_CATEGORIES }),
        }),
        {
            name: "category-storage",
            partialize: (state) => ({ categories: state.categories }),
            version: 1,
            merge: createValidatedMerge<CategoryState>(
                CategoryPersistedSchema,
                "categoryStore",
            ),
        },
    ),
);

export const useIncomeCategories = () =>
    useCategoryStore(
        useShallow((s) => s.categories.filter((c) => c.type === "income")),
    );

export const useExpenseCategories = () =>
    useCategoryStore(
        useShallow((s) => s.categories.filter((c) => c.type === "expense")),
    );