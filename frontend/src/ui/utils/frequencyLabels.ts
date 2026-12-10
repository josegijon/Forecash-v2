import type { Frequency } from "@core";

/** Etiquetas visibles de cada frecuencia, en el orden en que se ofrecen al usuario. */
export const FREQUENCY_LABELS: Record<Frequency, string> = {
    once: "Una vez",
    monthly: "Mensual",
    bimonthly: "Bimestral",
    quarterly: "Trimestral",
    semiannual: "Semestral",
    annual: "Anual",
};
