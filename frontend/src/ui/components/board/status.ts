/** Spanish month names, lower case, for sentences ("en marzo de 2027"). */
export const MONTH_NAMES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
] as const;

/** Board abbreviations ("MAR 27"). */
export const MONTH_SHORT = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"] as const;

export type MonthStatus = "on-time" | "below-cushion" | "no-funds";

/** How a month leaves: with funds, below the cushion, or without funds. */
export const statusFor = (balance: number, cushion: number): MonthStatus => {
    if (balance < 0) return "no-funds";
    if (cushion > 0 && balance < cushion) return "below-cushion";
    return "on-time";
};
