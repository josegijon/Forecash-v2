/** A round step (1, 2, 2.5 or 5 × 10ⁿ) so the axis reads 0 · 2k · 4k, never 11,2k. */
const niceStep = (span: number) => {
    const raw = span / 5;
    const pow = 10 ** Math.floor(Math.log10(raw || 1));
    return ([1, 2, 2.5, 5, 10].find((m) => m * pow >= raw) ?? 10) * pow;
};

/** Domain and ticks on round steps covering [bottom, top]. */
export const roundScale = (bottom: number, top: number) => {
    const step = niceStep(top - bottom || 1000);
    const lo = Math.floor(bottom / step) * step;
    const hi = Math.ceil(top / step) * step;
    const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
    return { domain: [lo, hi] as [number, number], ticks };
};

/** "12k", "2,5k", "800". */
export const kFormat = (v: number) =>
    Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })}k` : `${v}`;

/** Recharts axis tick styles shared by every chart on the board. */
export const AXIS_TICK_X = { fill: "var(--color-hall-700)", fontSize: 12, fontFamily: "Barlow Condensed", fontWeight: 600, letterSpacing: "0.06em" };
export const AXIS_TICK_Y = { fill: "var(--color-hall-700)", fontSize: 12, fontFamily: "Barlow" };
