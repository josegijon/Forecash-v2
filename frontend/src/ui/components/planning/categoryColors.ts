import type { Category } from "@/store";

/**
 * Fixed category colours: a category keeps the same colour and slot on
 * every screen. Assigned by its position among expense categories, so
 * renaming never repaints it. Literal class names so Tailwind sees them.
 */
const CATEGORY_CLASSES = [
    "bg-cat-1", "bg-cat-2", "bg-cat-3", "bg-cat-4",
    "bg-cat-5", "bg-cat-6", "bg-cat-7", "bg-cat-8",
] as const;

export const INCOME_COLOR_CLASS = "bg-on-time";

export const categoryColorClass = (categoryId: string, categories: Category[]): string => {
    const category = categories.find((c) => c.id === categoryId);
    if (category?.type === "income") return INCOME_COLOR_CLASS;

    const index = categories.filter((c) => c.type === "expense").findIndex((c) => c.id === categoryId);
    if (index < 0) return "bg-hall-500";
    return CATEGORY_CLASSES[index % CATEGORY_CLASSES.length];
};
