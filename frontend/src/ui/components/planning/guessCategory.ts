import type { Category } from "@/store";

/**
 * A first guess at an item's category from its name, so quick adds don't
 * all land in the first category. Keyed by the default categories' ids;
 * only used when that category still exists and the visitor hasn't picked one.
 */
const KEYWORDS: Record<string, RegExp> = {
    "cat-1": /n[oó]mina|sueldo|salario|paga/i,
    "cat-11": /freelance|extra|horas|encargo|clase/i,
    "cat-12": /ayuda|prestaci[oó]n|paro|beca|subsidio|pensi[oó]n/i,
    "cat-13": /alquiler cobrado|renta|inter[eé]s|dividendo/i,
    "cat-3": /alquiler|hipoteca|comunidad|piso|casa|fianza|ibi/i,
    "cat-8": /luz|agua|gas|internet|fibra|m[oó]vil|tel[eé]fono|factura/i,
    "cat-4": /comida|s[uú]per|mercado|compra/i,
    "cat-5": /gasolina|coche|metro|bus|abono|transporte|parking|taller/i,
    "cat-6": /pr[eé]stamo|cr[eé]dito|deuda|cuota|financiaci[oó]n/i,
    "cat-7": /netflix|spotify|suscripci[oó]n|hbo|disney|prime|gimnasio/i,
    "cat-9": /seguro|m[eé]dico|dentista|farmacia|salud/i,
    "cat-10": /viaje|vacaciones|ocio|cena|restaurante|concierto/i,
};

export const guessCategory = (name: string, type: "income" | "expense", categories: Category[]): string | undefined => {
    if (!name.trim()) return undefined;
    return categories.find((c) => c.type === type && KEYWORDS[c.id]?.test(name))?.id;
};

const EXAMPLES = {
    income: ["Nómina", "Paga extra", "Trabajo extra", "Ayuda"],
    expense: ["Alquiler", "Luz", "Comida", "Gasolina", "Seguro coche", "Gimnasio"],
};

/** A placeholder for the name field that isn't already in the plan. */
export const examplePlaceholder = (type: "income" | "expense", taken: string[]) => {
    const lower = taken.map((t) => t.toLowerCase());
    return EXAMPLES[type].find((e) => !lower.includes(e.toLowerCase())) ?? EXAMPLES[type][0];
};
