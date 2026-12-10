import { parseISODate } from "@core";

/** After this many days the starting balance is probably out of date. */
export const STALE_AFTER_DAYS = 31;

export const daysSince = (iso: string) => {
    const { year, month, day } = parseISODate(iso);
    const then = new Date(year, month, day);
    return Math.floor((Date.now() - then.getTime()) / 86_400_000);
};

/** "hace más de un mes" / "hace 3 meses". */
export const ago = (days: number) => {
    const months = Math.floor(days / 30);
    return months <= 1 ? "hace más de un mes" : `hace ${months} meses`;
};
