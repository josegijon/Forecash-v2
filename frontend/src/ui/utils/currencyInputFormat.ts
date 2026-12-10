// Formatea un número como texto localizado (es-ES)
export const formatDisplay = (num: number): string =>
    num.toLocaleString("es-ES", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

/** "1.500" or "12.000.000": dots splitting groups of exactly three digits. */
const THOUSANDS_ONLY = /^\d{1,3}(\.\d{3})+$/;

/**
 * Reads an amount typed the Spanish way. A comma is the decimal mark and
 * dots group thousands ("1.234,56"). Without a comma, dots that split
 * groups of three are thousands too ("1.500" is one thousand five hundred),
 * and any other dot is a decimal mark ("12.5"). Returns null when blank.
 */
export const parseAmount = (raw: string, allowNegative: boolean): number | null => {
    let s = raw.replace(/[\s€$£]/g, "");
    if (!allowNegative) s = s.replace(/-/g, "");
    const negative = s.startsWith("-");
    s = s.replace(/-/g, "");
    if (s === "") return null;

    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (THOUSANDS_ONLY.test(s)) s = s.replace(/\./g, "");

    const num = parseFloat(s);
    if (isNaN(num)) return null;
    return (negative ? -1 : 1) * (Math.round(num * 100) / 100);
};

/** Like parseAmount, but blank or unreadable text reads as 0. */
export const parseInput = (raw: string, allowNegative: boolean): number => parseAmount(raw, allowNegative) ?? 0;
